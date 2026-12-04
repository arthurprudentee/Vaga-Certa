import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { TabelaPreco, TipoVeiculo } from '../domain';
import type { TabelaPreco as TabelaPrecoDb } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { paraCentavos, PrecoEmCentavos } from '../registros/calculo-preco';
import { AtualizarPrecoDto } from './dto/preco.dto';

function precoParaApi(p: TabelaPrecoDb): TabelaPreco {
  return {
    tipo: p.tipo,
    primeiraHora: Number(p.primeiraHora),
    horaAdicional: Number(p.horaAdicional),
    diariaMaxima: Number(p.diariaMaxima),
    toleranciaMinutos: p.toleranciaMinutos,
  };
}

@Injectable()
export class PrecosService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(): Promise<TabelaPreco[]> {
    const precos = await this.prisma.tabelaPreco.findMany({
      orderBy: { primeiraHora: 'asc' },
    });
    return precos.map(precoParaApi);
  }

  async atualizar(
    tipo: TipoVeiculo,
    dto: AtualizarPrecoDto,
  ): Promise<TabelaPreco> {
    if (dto.diariaMaxima < dto.primeiraHora) {
      throw new BadRequestException(
        'diariaMaxima não pode ser menor que primeiraHora',
      );
    }
    const preco = await this.prisma.tabelaPreco.upsert({
      where: { tipo },
      update: dto,
      create: { tipo, ...dto },
    });
    return precoParaApi(preco);
  }

  /** Preço em centavos, pronto para o cálculo. */
  async precoEmCentavos(tipo: TipoVeiculo): Promise<PrecoEmCentavos> {
    const preco = await this.prisma.tabelaPreco.findUnique({ where: { tipo } });
    if (!preco) {
      // As migrations criam os 4 tipos; só acontece se alguém apagar a linha no banco.
      throw new InternalServerErrorException(
        `Tabela de preços sem valor para o tipo "${tipo}"`,
      );
    }
    return precoEmCentavos(preco);
  }

  /** Preços de todos os tipos em centavos (para calcular vários registros de uma vez). */
  async todosEmCentavos(): Promise<Map<TipoVeiculo, PrecoEmCentavos>> {
    const precos = await this.prisma.tabelaPreco.findMany();
    return new Map(precos.map((p) => [p.tipo, precoEmCentavos(p)]));
  }
}

function precoEmCentavos(preco: TabelaPrecoDb): PrecoEmCentavos {
  return {
    primeiraHora: paraCentavos(preco.primeiraHora),
    horaAdicional: paraCentavos(preco.horaAdicional),
    diariaMaxima: paraCentavos(preco.diariaMaxima),
    toleranciaMinutos: preco.toleranciaMinutos,
  };
}
