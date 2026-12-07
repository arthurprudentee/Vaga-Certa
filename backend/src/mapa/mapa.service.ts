import { BadRequestException, Injectable } from '@nestjs/common';
import type { CelulaMapa, MapaEstacionamento } from '../domain';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SalvarMapaDto } from './dto/mapa.dto';
import { problemasDoMapa, semVagasExcluidas } from './validacao-mapa';

/** Grade sugerida enquanto o administrador não salvou um mapa. */
const MAPA_INICIAL = { linhas: 6, colunas: 10 };
const ID_UNICO = 1;

@Injectable()
export class MapaService {
  constructor(private readonly prisma: PrismaService) {}

  async obter(): Promise<MapaEstacionamento> {
    const [mapa, vagas] = await Promise.all([
      this.prisma.mapaEstacionamento.findUnique({ where: { id: ID_UNICO } }),
      this.idsDasVagas(),
    ]);
    if (!mapa) return { ...MAPA_INICIAL, celulas: [] };
    return {
      linhas: mapa.linhas,
      colunas: mapa.colunas,
      celulas: semVagasExcluidas(
        mapa.celulas as unknown as CelulaMapa[],
        vagas,
      ),
      atualizadoEm: mapa.atualizadoEm.toISOString(),
    };
  }

  async salvar(dto: SalvarMapaDto): Promise<MapaEstacionamento> {
    const problemas = problemasDoMapa(dto, await this.idsDasVagas());
    if (problemas.length) throw new BadRequestException(problemas);

    // Grava só os campos conhecidos de cada quadro, em ordem de leitura (linha, coluna).
    const celulas: CelulaMapa[] = dto.celulas
      .map((c) => ({
        linha: c.linha,
        coluna: c.coluna,
        tipo: c.tipo,
        ...(c.tipo === 'vaga' && { vagaId: c.vagaId }),
      }))
      .sort((a, b) => a.linha - b.linha || a.coluna - b.coluna);
    const dados = {
      linhas: dto.linhas,
      colunas: dto.colunas,
      celulas: celulas as unknown as Prisma.InputJsonArray,
    };

    const mapa = await this.prisma.mapaEstacionamento.upsert({
      where: { id: ID_UNICO },
      update: dados,
      create: { id: ID_UNICO, ...dados },
    });
    return {
      linhas: dto.linhas,
      colunas: dto.colunas,
      celulas,
      atualizadoEm: mapa.atualizadoEm.toISOString(),
    };
  }

  private async idsDasVagas(): Promise<Set<string>> {
    const vagas = await this.prisma.vaga.findMany({ select: { id: true } });
    return new Set(vagas.map((v) => v.id));
  }
}
