import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CaixasService } from '../caixas/caixas.service';
import { traduzirErroPrisma } from '../common/erros-prisma';
import { CAMPOS_DONO } from '../common/mapeadores';
import { paginar } from '../common/paginacao';
import type {
  ContratoComMensalidades,
  ContratoMensalista,
  Mensalidade,
  MensalistaDoVeiculo,
  Pagina,
  SituacaoContrato,
} from '../domain';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { paraCentavos } from '../registros/calculo-preco';
import { calcularPagoAte, situacaoContrato } from './cobertura';
import {
  AtualizarContratoDto,
  CriarContratoDto,
  FiltroMensalistasQuery,
  PagarMensalidadeDto,
} from './dto/mensalista.dto';

type Db = Prisma.TransactionClient | PrismaService;

const MENSAGENS = {
  naoEncontrado: 'Contrato não encontrado',
  duplicado: 'Este cliente já tem um contrato de mensalista ativo',
  referenciaInvalida: 'Cliente não encontrado',
};

const DETALHES = {
  cliente: { select: CAMPOS_DONO },
  veiculos: {
    select: {
      veiculo: {
        select: {
          id: true,
          placa: true,
          tipo: true,
          modelo: true,
          clienteId: true,
        },
      },
    },
    orderBy: { veiculo: { placa: 'asc' } },
  },
  mensalidades: { select: { meses: true } },
} satisfies Prisma.ContratoInclude;

type ContratoDb = Prisma.ContratoGetPayload<{ include: typeof DETALHES }>;

const MENSALIDADE = {
  usuario: { select: { id: true, nome: true } },
} satisfies Prisma.MensalidadeInclude;

type MensalidadeDb = Prisma.MensalidadeGetPayload<{
  include: typeof MENSALIDADE;
}>;

const mesesPagos = (c: ContratoDb) =>
  c.mensalidades.reduce((soma, m) => soma + m.meses, 0);

/** Fim da cobertura e situação de um contrato no instante `agora`. */
function cobertura(c: ContratoDb, agora: Date) {
  const pagoAte = calcularPagoAte(c.inicio, mesesPagos(c));
  const situacao = situacaoContrato(
    { pagoAte, carenciaDias: c.carenciaDias, encerradoEm: c.encerradoEm },
    agora,
  );
  return { pagoAte, situacao };
}

function contratoParaApi(c: ContratoDb, agora: Date): ContratoMensalista {
  const { pagoAte, situacao } = cobertura(c, agora);
  return {
    id: c.id,
    cliente: c.cliente,
    // Veículo transferido para outro dono não fica mais coberto.
    veiculos: c.veiculos
      .map((v) => v.veiculo)
      .filter((v) => v.clienteId === c.clienteId)
      .map((v) => ({
        id: v.id,
        placa: v.placa,
        tipo: v.tipo,
        ...(v.modelo !== null && { modelo: v.modelo }),
      })),
    valorMensal: Number(c.valorMensal),
    carenciaDias: c.carenciaDias,
    inicio: c.inicio.toISOString(),
    pagoAte: pagoAte.toISOString(),
    situacao,
    ...(c.encerradoEm && { encerradoEm: c.encerradoEm.toISOString() }),
    ...(c.observacoes !== null && { observacoes: c.observacoes }),
    criadoEm: c.criadoEm.toISOString(),
  };
}

function mensalidadeParaApi(m: MensalidadeDb): Mensalidade {
  return {
    id: m.id,
    contratoId: m.contratoId,
    meses: m.meses,
    valor: Number(m.valor),
    periodoInicio: m.periodoInicio.toISOString(),
    periodoFim: m.periodoFim.toISOString(),
    formaPagamento: m.formaPagamento,
    caixaId: m.caixaId,
    operador: m.usuario,
    pagoEm: m.pagoEm.toISOString(),
  };
}

/** Ordem da lista: quem precisa de atenção primeiro. */
const PRIORIDADE: Record<SituacaoContrato, number> = {
  atrasado: 0,
  carencia: 1,
  em_dia: 2,
  encerrado: 3,
};

@Injectable()
export class MensalistasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly caixas: CaixasService,
  ) {}

  /**
   * Contratos com a situação de hoje. A situação depende da data, então o filtro
   * e a paginação são feitos em memória (um estacionamento tem poucas centenas de contratos).
   */
  async listar(
    query: FiltroMensalistasQuery,
  ): Promise<Pagina<ContratoMensalista>> {
    const where: Prisma.ContratoWhereInput = {
      encerradoEm: query.situacao === 'encerrado' ? { not: null } : null,
    };
    if (query.busca) {
      where.OR = [
        { cliente: { nome: { contains: query.busca, mode: 'insensitive' } } },
        {
          veiculos: {
            some: {
              veiculo: { placa: { contains: query.busca.toUpperCase() } },
            },
          },
        },
      ];
    }
    const agora = new Date();
    const contratos = (
      await this.prisma.contrato.findMany({ where, include: DETALHES })
    )
      .map((c) => contratoParaApi(c, agora))
      .filter((c) => !query.situacao || c.situacao === query.situacao)
      .sort(
        (a, b) =>
          PRIORIDADE[a.situacao] - PRIORIDADE[b.situacao] ||
          a.pagoAte.localeCompare(b.pagoAte) ||
          a.cliente.nome.localeCompare(b.cliente.nome),
      );
    const inicio = (query.pagina - 1) * query.porPagina;
    return paginar(
      contratos.slice(inicio, inicio + query.porPagina),
      contratos.length,
      query,
    );
  }

  async buscar(id: string): Promise<ContratoComMensalidades> {
    return this.detalhar(this.prisma, id);
  }

  /** Contratos (ativos e encerrados) de um cliente, o ativo primeiro. */
  async doCliente(clienteId: string): Promise<ContratoMensalista[]> {
    const agora = new Date();
    const contratos = await this.prisma.contrato.findMany({
      where: { clienteId },
      include: DETALHES,
      orderBy: [{ encerradoEm: { sort: 'desc', nulls: 'first' } }],
    });
    return contratos.map((c) => contratoParaApi(c, agora));
  }

  async criar(dto: CriarContratoDto): Promise<ContratoMensalista> {
    await this.conferirVeiculos(this.prisma, dto.clienteId, dto.veiculoIds);
    try {
      const contrato = await this.prisma.contrato.create({
        data: {
          clienteId: dto.clienteId,
          valorMensal: dto.valorMensal.toFixed(2),
          inicio: new Date(dto.inicio),
          ...(dto.carenciaDias !== undefined && {
            carenciaDias: dto.carenciaDias,
          }),
          ...(dto.observacoes && { observacoes: dto.observacoes }),
          veiculos: {
            create: dto.veiculoIds.map((veiculoId) => ({ veiculoId })),
          },
        },
        include: DETALHES,
      });
      return contratoParaApi(contrato, new Date());
    } catch (error) {
      throw traduzirErroPrisma(error, MENSAGENS);
    }
  }

  async atualizar(
    id: string,
    dto: AtualizarContratoDto,
  ): Promise<ContratoMensalista> {
    return this.prisma.$transaction(async (tx) => {
      const atual = await tx.contrato.findUnique({ where: { id } });
      if (!atual) throw new NotFoundException(MENSAGENS.naoEncontrado);
      if (atual.encerradoEm) {
        throw new ConflictException('Contrato encerrado não pode ser editado');
      }

      if (dto.veiculoIds) {
        await this.conferirVeiculos(tx, atual.clienteId, dto.veiculoIds);
        await tx.contratoVeiculo.deleteMany({ where: { contratoId: id } });
        await tx.contratoVeiculo.createMany({
          data: dto.veiculoIds.map((veiculoId) => ({
            contratoId: id,
            veiculoId,
          })),
        });
      }
      const contrato = await tx.contrato.update({
        where: { id },
        data: {
          ...(dto.valorMensal !== undefined && {
            valorMensal: dto.valorMensal.toFixed(2),
          }),
          ...(dto.carenciaDias !== undefined && {
            carenciaDias: dto.carenciaDias,
          }),
          ...(dto.observacoes !== undefined && {
            observacoes: dto.observacoes,
          }),
        },
        include: DETALHES,
      });
      return contratoParaApi(contrato, new Date());
    });
  }

  /** Encerra o contrato. Recusa se um veículo dele estiver estacionado como mensalista. */
  async encerrar(id: string): Promise<ContratoMensalista> {
    return this.prisma.$transaction(async (tx) => {
      await this.travar(tx, id);
      const estacionado = await tx.registro.findFirst({
        where: { contratoId: id, status: 'em_aberto' },
        select: { veiculo: { select: { placa: true } } },
      });
      if (estacionado) {
        throw new ConflictException(
          `O veículo ${estacionado.veiculo.placa} está estacionado como mensalista: registre a saída antes de encerrar`,
        );
      }
      const contrato = await tx.contrato.update({
        where: { id },
        data: { encerradoEm: new Date() },
        include: DETALHES,
      });
      return contratoParaApi(contrato, new Date());
    });
  }

  /**
   * Recebe N meses no caixa aberto do operador. O período pago começa no vencimento
   * atual: com mensalidades atrasadas, o pagamento quita primeiro os meses em atraso.
   */
  async pagar(
    id: string,
    dto: PagarMensalidadeDto,
    usuarioId: string,
  ): Promise<ContratoComMensalidades> {
    return this.prisma.$transaction(async (tx) => {
      const caixaId = await this.caixas.travarCaixaAberto(tx, usuarioId);
      if (!caixaId) {
        throw new ConflictException(
          'Abra o seu caixa antes de receber mensalidades',
        );
      }
      // Trava o contrato: dois pagamentos ao mesmo tempo não podem cobrir o mesmo período.
      await this.travar(tx, id);
      const contrato = await tx.contrato.findUniqueOrThrow({
        where: { id },
        include: DETALHES,
      });
      if (contrato.encerradoEm) {
        throw new ConflictException('Contrato encerrado não recebe pagamentos');
      }

      const jaPagos = mesesPagos(contrato);
      const centavos = paraCentavos(contrato.valorMensal) * dto.meses;
      await tx.mensalidade.create({
        data: {
          contratoId: id,
          meses: dto.meses,
          valor: (centavos / 100).toFixed(2),
          periodoInicio: calcularPagoAte(contrato.inicio, jaPagos),
          periodoFim: calcularPagoAte(contrato.inicio, jaPagos + dto.meses),
          formaPagamento: dto.formaPagamento,
          caixaId,
          usuarioId,
        },
      });
      return this.detalhar(tx, id);
    });
  }

  /** Usado na entrada: contrato ativo que cobre o veículo e se outro dele já está estacionado. */
  async doVeiculo(veiculoId: string): Promise<MensalistaDoVeiculo> {
    const veiculo = await this.prisma.veiculo.findUnique({
      where: { id: veiculoId },
      select: { clienteId: true },
    });
    if (!veiculo) throw new NotFoundException('Veículo não encontrado');

    const contrato = await this.prisma.contrato.findFirst({
      where: {
        clienteId: veiculo.clienteId,
        encerradoEm: null,
        veiculos: { some: { veiculoId } },
      },
      include: DETALHES,
    });
    if (!contrato) return { contrato: null };

    const outro = await this.prisma.registro.findFirst({
      where: {
        contratoId: contrato.id,
        status: 'em_aberto',
        veiculoId: { not: veiculoId },
      },
      select: { veiculo: { select: { placa: true } } },
    });
    return {
      contrato: contratoParaApi(contrato, new Date()),
      ...(outro && { outroVeiculoEstacionado: outro.veiculo.placa }),
    };
  }

  /**
   * Usado dentro da transação da entrada: id do contrato ativo que cobre o veículo,
   * se nenhum outro veículo dele estiver estacionado como mensalista (senão `null`, avulso).
   * O contrato atrasado também é ligado: se for quitado antes da saída, o veículo sai isento.
   */
  async contratoParaEntrada(
    tx: Prisma.TransactionClient,
    veiculo: { id: string; clienteId: string },
  ): Promise<string | null> {
    const contrato = await tx.contrato.findFirst({
      where: {
        clienteId: veiculo.clienteId,
        encerradoEm: null,
        veiculos: { some: { veiculoId: veiculo.id } },
      },
      select: { id: true },
    });
    if (!contrato) return null;
    const ocupado = await tx.registro.findFirst({
      where: { contratoId: contrato.id, status: 'em_aberto' },
      select: { id: true },
    });
    return ocupado ? null : contrato.id;
  }

  /** Situação e vencimento do contrato num instante (usado na prévia e na saída). */
  async situacaoEm(
    db: Db,
    contratoId: string,
    agora: Date,
  ): Promise<{ situacao: SituacaoContrato; pagoAte: Date }> {
    const contrato = await db.contrato.findUniqueOrThrow({
      where: { id: contratoId },
      include: DETALHES,
    });
    return cobertura(contrato, agora);
  }

  // ---------- auxiliares ----------

  private async detalhar(db: Db, id: string): Promise<ContratoComMensalidades> {
    const contrato = await db.contrato.findUnique({
      where: { id },
      include: DETALHES,
    });
    if (!contrato) throw new NotFoundException(MENSAGENS.naoEncontrado);
    const mensalidades = await db.mensalidade.findMany({
      where: { contratoId: id },
      include: MENSALIDADE,
      orderBy: { pagoEm: 'desc' },
    });
    return {
      ...contratoParaApi(contrato, new Date()),
      mensalidades: mensalidades.map(mensalidadeParaApi),
    };
  }

  /** Trava a linha do contrato até o fim da transação (404 se não existir). */
  private async travar(tx: Prisma.TransactionClient, id: string) {
    const [linha] = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM contratos WHERE id = ${id}::uuid FOR UPDATE`;
    if (!linha) throw new NotFoundException(MENSAGENS.naoEncontrado);
  }

  /** Os veículos precisam existir e ser do cliente do contrato. */
  private async conferirVeiculos(
    db: Db,
    clienteId: string,
    veiculoIds: string[],
  ) {
    const doCliente = await db.veiculo.count({
      where: { id: { in: veiculoIds }, clienteId },
    });
    if (doCliente !== veiculoIds.length) {
      throw new BadRequestException(
        'Todos os veículos do contrato precisam ser do cliente',
      );
    }
  }
}
