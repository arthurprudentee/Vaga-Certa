import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/auth.types';
import { intervalo, paginar } from '../common/paginacao';
import type { Pagina, TurnoCaixa } from '../domain';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { paraCentavos } from '../registros/calculo-preco';
import {
  AbrirCaixaDto,
  FecharCaixaDto,
  FiltroCaixasQuery,
} from './dto/caixa.dto';
import { calcularTotaisTurno, type SaidaComForma } from './totais-turno';

/** Saídas e mensalidades lançadas num turno. */
interface Lancamentos {
  saidas: SaidaComForma[];
  mensalidades: SaidaComForma[];
}
const SEM_LANCAMENTOS: Lancamentos = { saidas: [], mensalidades: [] };

const PESSOAS = {
  usuario: { select: { id: true, nome: true } },
  usuarioFechamento: { select: { id: true, nome: true } },
} satisfies Prisma.CaixaInclude;

type CaixaDb = Prisma.CaixaGetPayload<{ include: typeof PESSOAS }>;
type Db = Prisma.TransactionClient | PrismaService;

function caixaParaApi(c: CaixaDb, lancamentos: Lancamentos): TurnoCaixa {
  const contado =
    c.dinheiroContado !== null ? paraCentavos(c.dinheiroContado) : undefined;
  return {
    id: c.id,
    operador: c.usuario,
    abertoEm: c.abertoEm.toISOString(),
    fundoTroco: Number(c.fundoTroco),
    ...(c.fechadoEm && { fechadoEm: c.fechadoEm.toISOString() }),
    ...(c.usuarioFechamento && { fechadoPor: c.usuarioFechamento }),
    ...(c.dinheiroContado !== null && {
      dinheiroContado: Number(c.dinheiroContado),
    }),
    ...(c.observacoes !== null && { observacoes: c.observacoes }),
    totais: calcularTotaisTurno({
      fundoTrocoCentavos: paraCentavos(c.fundoTroco),
      saidas: lancamentos.saidas,
      mensalidades: lancamentos.mensalidades,
      ...(contado !== undefined && { dinheiroContadoCentavos: contado }),
    }),
  };
}

/** Porteiro só mexe no próprio caixa; administrador, em qualquer um. */
function conferirDono(usuarioIdDoCaixa: string, usuario: UsuarioAutenticado) {
  if (usuario.papel !== 'administrador' && usuarioIdDoCaixa !== usuario.id) {
    throw new ForbiddenException('Este caixa é de outro operador');
  }
}

@Injectable()
export class CaixasService {
  constructor(private readonly prisma: PrismaService) {}

  /** Caixa aberto do usuário logado (ou `null`). */
  async atual(usuarioId: string): Promise<TurnoCaixa | null> {
    const caixa = await this.prisma.caixa.findFirst({
      where: { usuarioId, fechadoEm: null },
      include: PESSOAS,
    });
    return caixa ? this.detalhar(this.prisma, caixa) : null;
  }

  async abrir(dto: AbrirCaixaDto, usuarioId: string): Promise<TurnoCaixa> {
    try {
      const caixa = await this.prisma.caixa.create({
        data: { usuarioId, fundoTroco: dto.fundoTroco.toFixed(2) },
        include: PESSOAS,
      });
      return caixaParaApi(caixa, SEM_LANCAMENTOS);
    } catch (error) {
      // Índice único parcial: um caixa aberto por operador.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Você já tem um caixa aberto');
      }
      throw error;
    }
  }

  /**
   * Fecha o caixa com a contagem do dinheiro. Trava a linha do caixa para que
   * nenhuma saída entre nele enquanto os totais são calculados.
   */
  async fechar(
    id: string,
    dto: FecharCaixaDto,
    usuario: UsuarioAutenticado,
  ): Promise<TurnoCaixa> {
    return this.prisma.$transaction(async (tx) => {
      const [linha] = await tx.$queryRaw<
        { usuario_id: string; fechado_em: Date | null }[]
      >`SELECT usuario_id, fechado_em FROM caixas WHERE id = ${id}::uuid FOR UPDATE`;
      if (!linha) throw new NotFoundException('Caixa não encontrado');
      conferirDono(linha.usuario_id, usuario);
      if (linha.fechado_em) {
        throw new ConflictException('Este caixa já foi fechado');
      }

      const caixa = await tx.caixa.update({
        where: { id },
        data: {
          fechadoEm: new Date(),
          usuarioFechamentoId: usuario.id,
          dinheiroContado: dto.dinheiroContado.toFixed(2),
          observacoes: dto.observacoes ?? null,
        },
        include: PESSOAS,
      });
      return this.detalhar(tx, caixa);
    });
  }

  async buscar(id: string, usuario: UsuarioAutenticado): Promise<TurnoCaixa> {
    const caixa = await this.prisma.caixa.findUnique({
      where: { id },
      include: PESSOAS,
    });
    if (!caixa) throw new NotFoundException('Caixa não encontrado');
    conferirDono(caixa.usuarioId, usuario);
    return this.detalhar(this.prisma, caixa);
  }

  /** Caixas mais recentes primeiro. Porteiro vê apenas os próprios. */
  async listar(
    query: FiltroCaixasQuery,
    usuario: UsuarioAutenticado,
  ): Promise<Pagina<TurnoCaixa>> {
    const usuarioId =
      usuario.papel === 'administrador' ? query.usuarioId : usuario.id;
    const where: Prisma.CaixaWhereInput = usuarioId ? { usuarioId } : {};
    if (query.situacao === 'aberto') where.fechadoEm = null;
    if (query.situacao === 'fechado') where.fechadoEm = { not: null };
    if (query.de || query.ate) {
      where.abertoEm = {
        ...(query.de && { gte: new Date(query.de) }),
        ...(query.ate && { lte: new Date(query.ate) }),
      };
    }

    const [caixas, total] = await this.prisma.$transaction([
      this.prisma.caixa.findMany({
        where,
        include: PESSOAS,
        orderBy: { abertoEm: 'desc' },
        ...intervalo(query),
      }),
      this.prisma.caixa.count({ where }),
    ]);

    const lancamentos = await this.lancamentosDosCaixas(
      this.prisma,
      caixas.map((c) => c.id),
    );
    return paginar(
      caixas.map((c) =>
        caixaParaApi(c, lancamentos.get(c.id) ?? SEM_LANCAMENTOS),
      ),
      total,
      query,
    );
  }

  /**
   * Usado na saída de veículo e no pagamento de mensalidade: trava e devolve o id do caixa aberto do operador
   * (ou `null`). Enquanto a transação da saída não terminar, o caixa não fecha.
   */
  async travarCaixaAberto(
    tx: Prisma.TransactionClient,
    usuarioId: string,
  ): Promise<string | null> {
    const [linha] = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM caixas
      WHERE usuario_id = ${usuarioId}::uuid AND fechado_em IS NULL
      FOR UPDATE`;
    return linha?.id ?? null;
  }

  // ---------- auxiliares ----------

  private async detalhar(db: Db, caixa: CaixaDb): Promise<TurnoCaixa> {
    const lancamentos = await this.lancamentosDosCaixas(db, [caixa.id]);
    return caixaParaApi(caixa, lancamentos.get(caixa.id) ?? SEM_LANCAMENTOS);
  }

  /** Saídas finalizadas e mensalidades de cada caixa, com valor e forma de pagamento. */
  private async lancamentosDosCaixas(
    db: Db,
    ids: string[],
  ): Promise<Map<string, Lancamentos>> {
    const porCaixa = new Map<string, Lancamentos>();
    if (ids.length === 0) return porCaixa;
    const [registros, mensalidades] = await Promise.all([
      db.registro.findMany({
        where: { caixaId: { in: ids }, status: 'finalizado' },
        select: { caixaId: true, valorCobrado: true, formaPagamento: true },
      }),
      db.mensalidade.findMany({
        where: { caixaId: { in: ids } },
        select: { caixaId: true, valor: true, formaPagamento: true },
      }),
    ]);
    const doCaixa = (id: string) => {
      let l = porCaixa.get(id);
      if (!l) porCaixa.set(id, (l = { saidas: [], mensalidades: [] }));
      return l;
    };
    for (const r of registros) {
      doCaixa(r.caixaId!).saidas.push({
        centavos: paraCentavos(r.valorCobrado ?? 0),
        forma: r.formaPagamento,
      });
    }
    for (const m of mensalidades) {
      doCaixa(m.caixaId).mensalidades.push({
        centavos: paraCentavos(m.valor),
        forma: m.formaPagamento,
      });
    }
    return porCaixa;
  }
}
