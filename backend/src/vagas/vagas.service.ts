import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { traduzirErroPrisma } from '../common/erros-prisma';
import { vagaParaApi } from '../common/mapeadores';
import type { ResumoVagas, Vaga } from '../domain';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  AtualizarVagaDto,
  CriarVagaDto,
  FiltroVagasQuery,
} from './dto/vaga.dto';

const MENSAGENS = {
  duplicado: 'Já existe uma vaga com este número',
  naoEncontrado: 'Vaga não encontrada',
};

@Injectable()
export class VagasService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(filtro: FiltroVagasQuery): Promise<Vaga[]> {
    const where: Prisma.VagaWhereInput = {};
    if (filtro.status) where.status = filtro.status;
    if (filtro.tipo) where.tipo = filtro.tipo;

    const vagas = await this.prisma.vaga.findMany({
      where,
      orderBy: { numero: 'asc' },
    });
    return vagas.map(vagaParaApi);
  }

  async resumo(): Promise<ResumoVagas> {
    const grupos = await this.prisma.vaga.groupBy({
      by: ['status'],
      _count: { _all: true },
    });
    const resumo: ResumoVagas = {
      total: 0,
      livre: 0,
      ocupada: 0,
      manutencao: 0,
    };
    for (const grupo of grupos) {
      resumo[grupo.status] = grupo._count._all;
      resumo.total += grupo._count._all;
    }
    return resumo;
  }

  async buscar(id: string): Promise<Vaga> {
    const vaga = await this.prisma.vaga.findUnique({ where: { id } });
    if (!vaga) throw new NotFoundException(MENSAGENS.naoEncontrado);
    return vagaParaApi(vaga);
  }

  async criar(dto: CriarVagaDto): Promise<Vaga> {
    try {
      const vaga = await this.prisma.vaga.create({
        data: {
          numero: dto.numero,
          tipo: dto.tipo,
          ...(dto.status && { status: dto.status }),
          ...(dto.observacoes && { observacoes: dto.observacoes }),
        },
      });
      return vagaParaApi(vaga);
    } catch (error) {
      throw traduzirErroPrisma(error, MENSAGENS);
    }
  }

  async atualizar(id: string, dto: AtualizarVagaDto): Promise<Vaga> {
    const data: Prisma.VagaUpdateInput = {};
    if (dto.numero !== undefined) data.numero = dto.numero;
    if (dto.tipo !== undefined) data.tipo = dto.tipo;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.observacoes !== undefined) data.observacoes = dto.observacoes;

    // Status e tipo não podem mudar enquanto há um veículo na vaga.
    // A condição vai no próprio UPDATE para não haver corrida com uma entrada simultânea.
    const mudaOcupacao = dto.status !== undefined || dto.tipo !== undefined;
    const where: Prisma.VagaWhereInput = mudaOcupacao
      ? { id, status: { not: 'ocupada' } }
      : { id };

    try {
      const { count } = await this.prisma.vaga.updateMany({ where, data });
      if (count === 0) {
        const existe = await this.prisma.vaga.findUnique({ where: { id } });
        if (!existe) throw new NotFoundException(MENSAGENS.naoEncontrado);
        throw new ConflictException(
          'Vaga ocupada: registre a saída do veículo antes de mudar status ou tipo',
        );
      }
    } catch (error) {
      throw traduzirErroPrisma(error, MENSAGENS);
    }
    return this.buscar(id);
  }

  async remover(id: string): Promise<void> {
    try {
      await this.prisma.vaga.delete({ where: { id } });
    } catch (error) {
      throw traduzirErroPrisma(error, {
        ...MENSAGENS,
        emUso:
          'Vaga possui histórico de registros e não pode ser excluída (coloque em manutenção)',
      });
    }
  }
}
