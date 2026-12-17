import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CaixasService } from '../caixas/caixas.service';
import { intervalo, paginar } from '../common/paginacao';
import { isento } from '../mensalistas/cobertura';
import { MensalistasService } from '../mensalistas/mensalistas.service';
import type {
  Pagina,
  PreviaSaida,
  RegistroDetalhado,
  ResumoCaixa,
} from '../domain';
import { Prisma } from '../generated/prisma/client';
import { PrecosService } from '../precos/precos.service';
import { PrismaService } from '../prisma/prisma.service';
import { calcularValor, paraCentavos, paraReais } from './calculo-preco';
import {
  CaixaQuery,
  EntradaDto,
  FiltroRegistrosQuery,
  SaidaDto,
} from './dto/registro.dto';
import { montarResumoCaixa } from './resumo-caixa';

const emReais = (centavos: number) =>
  `R$ ${(centavos / 100).toFixed(2).replace('.', ',')}`;

/** Limite do período do caixa (evita somar anos de registros de uma vez). */
const MAXIMO_DIAS_CAIXA = 366;

const DETALHES = {
  vaga: { select: { id: true, numero: true } },
  veiculo: {
    select: {
      id: true,
      placa: true,
      tipo: true,
      modelo: true,
      cliente: { select: { id: true, nome: true } },
    },
  },
} satisfies Prisma.RegistroInclude;

type RegistroDb = Prisma.RegistroGetPayload<{ include: typeof DETALHES }>;
type Transacao = Prisma.TransactionClient;

function registroParaApi(r: RegistroDb): RegistroDetalhado {
  const { cliente, ...veiculo } = r.veiculo;
  return {
    id: r.id,
    vagaId: r.vagaId,
    veiculoId: r.veiculoId,
    entrada: r.entrada.toISOString(),
    status: r.status,
    usuarioEntradaId: r.usuarioEntradaId,
    ...(r.saida && { saida: r.saida.toISOString() }),
    ...(r.valorCobrado !== null && { valorCobrado: Number(r.valorCobrado) }),
    ...(r.usuarioSaidaId && { usuarioSaidaId: r.usuarioSaidaId }),
    ...(r.formaPagamento && { formaPagamento: r.formaPagamento }),
    ...(r.caixaId && { caixaId: r.caixaId }),
    ...(r.contratoId && { contratoId: r.contratoId }),
    vaga: r.vaga,
    veiculo: {
      id: veiculo.id,
      placa: veiculo.placa,
      tipo: veiculo.tipo,
      ...(veiculo.modelo !== null && { modelo: veiculo.modelo }),
    },
    cliente,
  };
}

@Injectable()
export class RegistrosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly precos: PrecosService,
    private readonly caixas: CaixasService,
    private readonly mensalistas: MensalistasService,
  ) {}

  /**
   * Entrada: valida veículo e vaga, ocupa a vaga e abre o registro — tudo numa transação.
   * Se qualquer passo falhar, nada é gravado. Veículo coberto por contrato de mensalista
   * entra ligado ao contrato (um veículo do contrato por vez; os demais entram como avulsos).
   */
  async entrada(
    dto: EntradaDto,
    usuarioId: string,
  ): Promise<RegistroDetalhado> {
    return this.prisma.$transaction(async (tx) => {
      const veiculo = await tx.veiculo.findUnique({
        where: { placa: dto.placa },
      });
      if (!veiculo) {
        throw new NotFoundException(
          'Veículo não cadastrado. Cadastre o cliente e o veículo antes da entrada.',
        );
      }

      const jaEstacionado = await tx.registro.findFirst({
        where: { veiculoId: veiculo.id, status: 'em_aberto' },
        include: { vaga: { select: { numero: true } } },
      });
      if (jaEstacionado) {
        throw new ConflictException(
          `Veículo ${veiculo.placa} já está estacionado na vaga ${jaEstacionado.vaga.numero}`,
        );
      }

      // Ocupa a vaga só se estiver livre e for do tipo certo — numa única operação,
      // para que duas entradas simultâneas na mesma vaga não passem ao mesmo tempo.
      const { count } = await tx.vaga.updateMany({
        where: { id: dto.vagaId, status: 'livre', tipo: veiculo.tipo },
        data: { status: 'ocupada' },
      });
      if (count === 0)
        await this.explicarVagaIndisponivel(tx, dto.vagaId, veiculo.tipo);

      const contratoId = await this.mensalistas.contratoParaEntrada(
        tx,
        veiculo,
      );

      try {
        const registro = await tx.registro.create({
          data: {
            vagaId: dto.vagaId,
            veiculoId: veiculo.id,
            usuarioEntradaId: usuarioId,
            contratoId,
          },
          include: DETALHES,
        });
        return registroParaApi(registro);
      } catch (error) {
        // Proteção extra do banco (índice único parcial) para corridas.
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          throw new ConflictException(
            'Já existe uma entrada em aberto para este veículo ou vaga',
          );
        }
        throw error;
      }
    });
  }

  /** Quanto custaria sair agora (não grava nada). */
  async previa(id: string): Promise<PreviaSaida> {
    const registro = await this.buscarEmAberto(this.prisma, id);
    const agora = new Date();
    const { minutos, centavos, mensalista } = await this.calcularSaida(
      this.prisma,
      registro,
      agora,
    );
    return {
      registroId: registro.id,
      entrada: registro.entrada.toISOString(),
      saida: agora.toISOString(),
      minutos,
      valor: paraReais(centavos),
      ...(mensalista && {
        mensalista: {
          contratoId: mensalista.contratoId,
          situacao: mensalista.situacao,
          pagoAte: mensalista.pagoAte.toISOString(),
          isento: mensalista.isento,
        },
      }),
    };
  }

  /**
   * Saída: calcula o valor, finaliza o registro e libera a vaga.
   * Saída cobrada exige a forma de pagamento e o caixa do operador aberto;
   * a saída entra no caixa aberto (se houver), mesmo sem cobrança.
   */
  async saida(
    id: string,
    dto: SaidaDto,
    usuarioId: string,
  ): Promise<RegistroDetalhado> {
    return this.prisma.$transaction(async (tx) => {
      const registro = await this.buscarEmAberto(tx, id);
      const agora = new Date();
      const { centavos } = await this.calcularSaida(tx, registro, agora);

      if (
        dto.valorConfirmado !== undefined &&
        paraCentavos(dto.valorConfirmado) !== centavos
      ) {
        throw new ConflictException(
          `O valor mudou para ${emReais(centavos)}. Confira com o cliente e confirme de novo.`,
        );
      }
      const cobrada = centavos > 0;
      if (cobrada && !dto.formaPagamento) {
        throw new BadRequestException('Informe a forma de pagamento');
      }
      const caixaId = await this.caixas.travarCaixaAberto(tx, usuarioId);
      if (cobrada && !caixaId) {
        throw new ConflictException(
          'Abra o seu caixa antes de registrar saídas cobradas',
        );
      }

      return this.encerrar(tx, registro, {
        status: 'finalizado',
        saida: agora,
        valorCobrado: (centavos / 100).toFixed(2),
        usuarioSaidaId: usuarioId,
        formaPagamento: cobrada ? (dto.formaPagamento ?? null) : null,
        caixaId,
      });
    });
  }

  /** Cancelamento (entrada lançada por engano): libera a vaga sem cobrar. */
  async cancelar(id: string, usuarioId: string): Promise<RegistroDetalhado> {
    return this.prisma.$transaction(async (tx) => {
      const registro = await this.buscarEmAberto(tx, id);
      return this.encerrar(tx, registro, {
        status: 'cancelado',
        saida: new Date(),
        usuarioSaidaId: usuarioId,
      });
    });
  }

  async listar(
    query: FiltroRegistrosQuery,
  ): Promise<Pagina<RegistroDetalhado>> {
    const where: Prisma.RegistroWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.vagaId) where.vagaId = query.vagaId;
    if (query.placa || query.clienteId) {
      where.veiculo = {
        ...(query.placa && { placa: { contains: query.placa } }),
        ...(query.clienteId && { clienteId: query.clienteId }),
      };
    }
    if (query.de || query.ate) {
      where[query.periodoPor ?? 'entrada'] = {
        ...(query.de && { gte: new Date(query.de) }),
        ...(query.ate && { lte: new Date(query.ate) }),
      };
    }

    const [registros, total] = await this.prisma.$transaction([
      this.prisma.registro.findMany({
        where,
        include: DETALHES,
        orderBy: { [query.periodoPor ?? 'entrada']: 'desc' },
        ...intervalo(query),
      }),
      this.prisma.registro.count({ where }),
    ]);
    return paginar(registros.map(registroParaApi), total, query);
  }

  /**
   * Caixa do período: o que foi recebido nas saídas entre `de` e `ate`
   * (por tipo de veículo e por operador) e quanto os estacionados agora pagariam.
   */
  async caixa(query: CaixaQuery): Promise<ResumoCaixa> {
    const de = new Date(query.de);
    const ate = new Date(query.ate);
    if (de > ate) {
      throw new BadRequestException('de deve ser anterior a ate');
    }
    if (ate.getTime() - de.getTime() > MAXIMO_DIAS_CAIXA * 86_400_000) {
      throw new BadRequestException(
        `O período do caixa pode ter no máximo ${MAXIMO_DIAS_CAIXA} dias`,
      );
    }

    const noPeriodo = { saida: { gte: de, lte: ate } };
    const [saidas, mensalidades, cancelamentos, abertos, precos] =
      await Promise.all([
        this.prisma.registro.findMany({
          where: { status: 'finalizado', ...noPeriodo },
          select: {
            valorCobrado: true,
            formaPagamento: true,
            veiculo: { select: { tipo: true } },
            usuarioSaida: { select: { id: true, nome: true } },
          },
        }),
        this.prisma.mensalidade.findMany({
          where: { pagoEm: { gte: de, lte: ate } },
          select: {
            valor: true,
            formaPagamento: true,
            usuario: { select: { id: true, nome: true } },
          },
        }),
        this.prisma.registro.count({
          where: { status: 'cancelado', ...noPeriodo },
        }),
        this.prisma.registro.findMany({
          where: { status: 'em_aberto' },
          select: {
            entrada: true,
            contratoId: true,
            veiculo: { select: { tipo: true } },
          },
        }),
        this.precos.todosEmCentavos(),
      ]);

    return montarResumoCaixa({
      de,
      ate,
      agora: new Date(),
      saidas: saidas.map((s) => ({
        centavos: paraCentavos(s.valorCobrado ?? 0),
        tipo: s.veiculo.tipo,
        // Registro finalizado sempre tem quem deu a saída.
        operador: s.usuarioSaida ?? { id: '-', nome: 'Desconhecido' },
        forma: s.formaPagamento,
      })),
      mensalidades: mensalidades.map((m) => ({
        centavos: paraCentavos(m.valor),
        forma: m.formaPagamento,
        operador: m.usuario,
      })),
      cancelamentos,
      abertos: abertos.map((a) => ({
        entrada: a.entrada,
        tipo: a.veiculo.tipo,
        mensalista: a.contratoId !== null,
      })),
      precos,
    });
  }

  async buscar(id: string): Promise<RegistroDetalhado> {
    const registro = await this.prisma.registro.findUnique({
      where: { id },
      include: DETALHES,
    });
    if (!registro) throw new NotFoundException('Registro não encontrado');
    return registroParaApi(registro);
  }

  // ---------- auxiliares ----------

  /**
   * Valor da saída em `agora`: o avulso pela tabela de preços, ou zero se o veículo
   * entrou como mensalista e o contrato está em dia ou na carência.
   */
  private async calcularSaida(
    db: Transacao | PrismaService,
    registro: RegistroDb,
    agora: Date,
  ) {
    const preco = await this.precos.precoEmCentavos(registro.veiculo.tipo);
    const avulso = calcularValor(registro.entrada, agora, preco);
    if (!registro.contratoId) return { ...avulso, mensalista: null };

    const { situacao, pagoAte } = await this.mensalistas.situacaoEm(
      db,
      registro.contratoId,
      agora,
    );
    const semCobranca = isento(situacao);
    return {
      minutos: avulso.minutos,
      centavos: semCobranca ? 0 : avulso.centavos,
      mensalista: {
        contratoId: registro.contratoId,
        situacao,
        pagoAte,
        isento: semCobranca,
      },
    };
  }

  private async buscarEmAberto(
    db: Transacao | PrismaService,
    id: string,
  ): Promise<RegistroDb> {
    const registro = await db.registro.findUnique({
      where: { id },
      include: DETALHES,
    });
    if (!registro) throw new NotFoundException('Registro não encontrado');
    if (registro.status !== 'em_aberto') {
      throw new ConflictException(`Este registro já está ${registro.status}`);
    }
    return registro;
  }

  /** Fecha o registro (só se ainda estiver em aberto) e libera a vaga. */
  private async encerrar(
    tx: Transacao,
    registro: RegistroDb,
    data: Prisma.RegistroUncheckedUpdateManyInput,
  ): Promise<RegistroDetalhado> {
    const { count } = await tx.registro.updateMany({
      where: { id: registro.id, status: 'em_aberto' },
      data,
    });
    if (count === 0) {
      throw new ConflictException(
        'Este registro acabou de ser encerrado por outra operação',
      );
    }
    await tx.vaga.update({
      where: { id: registro.vagaId },
      data: { status: 'livre' },
    });
    const atualizado = await tx.registro.findUniqueOrThrow({
      where: { id: registro.id },
      include: DETALHES,
    });
    return registroParaApi(atualizado);
  }

  /** Descobre por que a vaga não pôde ser ocupada e lança o erro adequado. */
  private async explicarVagaIndisponivel(
    tx: Transacao,
    vagaId: string,
    tipoVeiculo: string,
  ): Promise<never> {
    const vaga = await tx.vaga.findUnique({ where: { id: vagaId } });
    if (!vaga) throw new NotFoundException('Vaga não encontrada');
    if (vaga.status === 'ocupada') {
      throw new ConflictException(`Vaga ${vaga.numero} já está ocupada`);
    }
    if (vaga.status === 'manutencao') {
      throw new ConflictException(`Vaga ${vaga.numero} está em manutenção`);
    }
    throw new BadRequestException(
      `Vaga ${vaga.numero} é para ${vaga.tipo}; o veículo é ${tipoVeiculo}`,
    );
  }
}
