import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { intervalo, paginar } from '../common/paginacao';
import type { Pagina, PreviaSaida, RegistroDetalhado } from '../domain';
import { Prisma } from '../generated/prisma/client';
import { PrecosService } from '../precos/precos.service';
import { PrismaService } from '../prisma/prisma.service';
import { calcularValor, paraReais } from './calculo-preco';
import { EntradaDto, FiltroRegistrosQuery } from './dto/registro.dto';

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
  ) {}

  /**
   * Entrada: valida veículo e vaga, ocupa a vaga e abre o registro — tudo numa transação.
   * Se qualquer passo falhar, nada é gravado.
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

      try {
        const registro = await tx.registro.create({
          data: {
            vagaId: dto.vagaId,
            veiculoId: veiculo.id,
            usuarioEntradaId: usuarioId,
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
    const preco = await this.precos.precoEmCentavos(registro.veiculo.tipo);
    const { minutos, centavos } = calcularValor(registro.entrada, agora, preco);
    return {
      registroId: registro.id,
      entrada: registro.entrada.toISOString(),
      saida: agora.toISOString(),
      minutos,
      valor: paraReais(centavos),
    };
  }

  /** Saída: calcula o valor, finaliza o registro e libera a vaga. */
  async saida(id: string, usuarioId: string): Promise<RegistroDetalhado> {
    return this.prisma.$transaction(async (tx) => {
      const registro = await this.buscarEmAberto(tx, id);
      const agora = new Date();
      const preco = await this.precos.precoEmCentavos(registro.veiculo.tipo);
      const { centavos } = calcularValor(registro.entrada, agora, preco);

      return this.encerrar(tx, registro, {
        status: 'finalizado',
        saida: agora,
        valorCobrado: (centavos / 100).toFixed(2),
        usuarioSaidaId: usuarioId,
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
      where.entrada = {
        ...(query.de && { gte: new Date(query.de) }),
        ...(query.ate && { lte: new Date(query.ate) }),
      };
    }

    const [registros, total] = await this.prisma.$transaction([
      this.prisma.registro.findMany({
        where,
        include: DETALHES,
        orderBy: { entrada: 'desc' },
        ...intervalo(query),
      }),
      this.prisma.registro.count({ where }),
    ]);
    return paginar(registros.map(registroParaApi), total, query);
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
