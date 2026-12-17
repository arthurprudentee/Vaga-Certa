import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { normalizarPlaca } from '../common/documentos';
import { traduzirErroPrisma } from '../common/erros-prisma';
import {
  CAMPOS_DONO,
  veiculoDetalhadoParaApi,
  veiculoParaApi,
} from '../common/mapeadores';
import { intervalo, paginar } from '../common/paginacao';
import type { Pagina, Veiculo, VeiculoDetalhado } from '../domain';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  AtualizarVeiculoDto,
  CriarVeiculoDto,
  FiltroVeiculosQuery,
} from './dto/veiculo.dto';

const MENSAGENS = {
  duplicado: 'Já existe um veículo com esta placa',
  naoEncontrado: 'Veículo não encontrado',
  referenciaInvalida: 'Cliente não encontrado',
};

const COM_DONO = { cliente: { select: CAMPOS_DONO } } as const;

@Injectable()
export class VeiculosService {
  constructor(private readonly prisma: PrismaService) {}

  /** Busca por placa (parcial, ignora hífen/maiúsculas) ou modelo. */
  async listar(query: FiltroVeiculosQuery): Promise<Pagina<VeiculoDetalhado>> {
    const where: Prisma.VeiculoWhereInput = {};
    if (query.clienteId) where.clienteId = query.clienteId;
    if (query.busca) {
      where.OR = [
        { placa: { contains: normalizarPlaca(query.busca) } },
        { modelo: { contains: query.busca, mode: 'insensitive' } },
      ];
    }

    const [veiculos, total] = await this.prisma.$transaction([
      this.prisma.veiculo.findMany({
        where,
        include: COM_DONO,
        orderBy: { placa: 'asc' },
        ...intervalo(query),
      }),
      this.prisma.veiculo.count({ where }),
    ]);
    return paginar(veiculos.map(veiculoDetalhadoParaApi), total, query);
  }

  async buscar(id: string): Promise<VeiculoDetalhado> {
    const veiculo = await this.prisma.veiculo.findUnique({
      where: { id },
      include: COM_DONO,
    });
    if (!veiculo) throw new NotFoundException(MENSAGENS.naoEncontrado);
    return veiculoDetalhadoParaApi(veiculo);
  }

  /** Busca exata pela placa — usada pelo porteiro na entrada. */
  async buscarPorPlaca(placa: string): Promise<VeiculoDetalhado> {
    const veiculo = await this.prisma.veiculo.findUnique({
      where: { placa: normalizarPlaca(placa) },
      include: COM_DONO,
    });
    if (!veiculo) {
      throw new NotFoundException('Nenhum veículo cadastrado com esta placa');
    }
    return veiculoDetalhadoParaApi(veiculo);
  }

  async criar(dto: CriarVeiculoDto): Promise<Veiculo> {
    try {
      const veiculo = await this.prisma.veiculo.create({
        data: {
          placa: dto.placa,
          tipo: dto.tipo,
          clienteId: dto.clienteId,
          ...(dto.modelo && { modelo: dto.modelo }),
          ...(dto.cor && { cor: dto.cor }),
        },
      });
      return veiculoParaApi(veiculo);
    } catch (error) {
      throw traduzirErroPrisma(error, MENSAGENS);
    }
  }

  async atualizar(id: string, dto: AtualizarVeiculoDto): Promise<Veiculo> {
    if (dto.tipo !== undefined) {
      const estacionado = await this.prisma.registro.findFirst({
        where: { veiculoId: id, status: 'em_aberto' },
        select: { id: true },
      });
      if (estacionado) {
        throw new ConflictException(
          'Veículo está estacionado: registre a saída antes de mudar o tipo',
        );
      }
    }

    const data: Prisma.VeiculoUncheckedUpdateInput = {};
    if (dto.placa !== undefined) data.placa = dto.placa;
    if (dto.tipo !== undefined) data.tipo = dto.tipo;
    if (dto.clienteId !== undefined) data.clienteId = dto.clienteId;
    if (dto.modelo !== undefined) data.modelo = dto.modelo;
    if (dto.cor !== undefined) data.cor = dto.cor;

    try {
      const veiculo = await this.prisma.$transaction(async (tx) => {
        const atualizado = await tx.veiculo.update({ where: { id }, data });
        // Transferido para outro dono: sai do contrato de mensalista do dono anterior.
        if (dto.clienteId !== undefined) {
          await tx.contratoVeiculo.deleteMany({
            where: {
              veiculoId: id,
              contrato: { clienteId: { not: dto.clienteId } },
            },
          });
        }
        return atualizado;
      });
      return veiculoParaApi(veiculo);
    } catch (error) {
      throw traduzirErroPrisma(error, MENSAGENS);
    }
  }

  async remover(id: string): Promise<void> {
    try {
      await this.prisma.veiculo.delete({ where: { id } });
    } catch (error) {
      throw traduzirErroPrisma(error, {
        ...MENSAGENS,
        emUso: 'Veículo possui histórico de registros e não pode ser excluído',
      });
    }
  }
}
