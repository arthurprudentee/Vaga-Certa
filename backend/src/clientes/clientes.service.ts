import { Injectable, NotFoundException } from '@nestjs/common';
import { apenasDigitos } from '../common/documentos';
import { traduzirErroPrisma } from '../common/erros-prisma';
import { clienteParaApi, veiculoParaApi } from '../common/mapeadores';
import { intervalo, PaginacaoQuery, paginar } from '../common/paginacao';
import type { Cliente, ClienteDetalhado, Pagina } from '../domain';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AtualizarClienteDto, CriarClienteDto } from './dto/cliente.dto';

const MENSAGENS = {
  duplicado: 'Já existe um cliente com este CPF',
  naoEncontrado: 'Cliente não encontrado',
};

@Injectable()
export class ClientesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Busca por nome (parcial), CPF (início) ou telefone (parcial). */
  async listar(query: PaginacaoQuery): Promise<Pagina<Cliente>> {
    const where: Prisma.ClienteWhereInput = {};
    if (query.busca) {
      const numeros = apenasDigitos(query.busca);
      where.OR = [
        { nome: { contains: query.busca, mode: 'insensitive' } },
        ...(numeros
          ? [
              { cpf: { startsWith: numeros } },
              { telefone: { contains: numeros } },
            ]
          : []),
      ];
    }

    const [clientes, total] = await this.prisma.$transaction([
      this.prisma.cliente.findMany({
        where,
        orderBy: { nome: 'asc' },
        ...intervalo(query),
      }),
      this.prisma.cliente.count({ where }),
    ]);
    return paginar(clientes.map(clienteParaApi), total, query);
  }

  async buscar(id: string): Promise<ClienteDetalhado> {
    const cliente = await this.prisma.cliente.findUnique({
      where: { id },
      include: { veiculos: { orderBy: { placa: 'asc' } } },
    });
    if (!cliente) throw new NotFoundException(MENSAGENS.naoEncontrado);
    return {
      ...clienteParaApi(cliente),
      veiculos: cliente.veiculos.map(veiculoParaApi),
    };
  }

  async criar(dto: CriarClienteDto): Promise<Cliente> {
    try {
      const cliente = await this.prisma.cliente.create({
        data: {
          nome: dto.nome,
          cpf: dto.cpf,
          telefone: dto.telefone,
          ...(dto.email && { email: dto.email }),
        },
      });
      return clienteParaApi(cliente);
    } catch (error) {
      throw traduzirErroPrisma(error, MENSAGENS);
    }
  }

  async atualizar(id: string, dto: AtualizarClienteDto): Promise<Cliente> {
    const data: Prisma.ClienteUpdateInput = {};
    if (dto.nome !== undefined) data.nome = dto.nome;
    if (dto.cpf !== undefined) data.cpf = dto.cpf;
    if (dto.telefone !== undefined) data.telefone = dto.telefone;
    if (dto.email !== undefined) data.email = dto.email;

    try {
      const cliente = await this.prisma.cliente.update({ where: { id }, data });
      return clienteParaApi(cliente);
    } catch (error) {
      throw traduzirErroPrisma(error, MENSAGENS);
    }
  }

  async remover(id: string): Promise<void> {
    try {
      await this.prisma.cliente.delete({ where: { id } });
    } catch (error) {
      throw traduzirErroPrisma(error, {
        ...MENSAGENS,
        emUso: 'Cliente possui veículos cadastrados; remova-os antes',
      });
    }
  }
}
