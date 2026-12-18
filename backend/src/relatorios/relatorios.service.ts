import { Injectable } from '@nestjs/common';
import type {
  RelatorioFinanceiro,
  RelatorioInformativo,
  RelatorioOperacional,
} from '../domain';
import { PrecosService } from '../precos/precos.service';
import { PrismaService } from '../prisma/prisma.service';
import { paraCentavos } from '../registros/calculo-preco';
import { RelatorioQuery } from './dto/relatorio.dto';
import { periodoAnterior, TIPOS, validarPeriodo } from './periodo';
import { montarRelatorioFinanceiro } from './relatorio-financeiro';
import { clientesFrequentes } from './relatorio-informativo';
import { montarRelatorioOperacional } from './relatorio-operacional';

/** Busca no banco só o necessário e deixa os cálculos para as funções puras. */
@Injectable()
export class RelatoriosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly precos: PrecosService,
  ) {}

  async informativo(query: RelatorioQuery): Promise<RelatorioInformativo> {
    const { de, ate } = this.periodo(query);
    const criadoNoPeriodo = { criadoEm: { gte: de, lte: ate } };

    const [
      clientes,
      clientesNovos,
      veiculosPorTipo,
      veiculosNovos,
      vagas,
      usuarios,
      visitas,
    ] = await Promise.all([
      this.prisma.cliente.count(),
      this.prisma.cliente.count({ where: criadoNoPeriodo }),
      this.prisma.veiculo.groupBy({ by: ['tipo'], _count: { _all: true } }),
      this.prisma.veiculo.count({ where: criadoNoPeriodo }),
      this.prisma.vaga.groupBy({
        by: ['tipo', 'status'],
        _count: { _all: true },
      }),
      this.prisma.usuario.groupBy({
        by: ['papel', 'ativo'],
        _count: { _all: true },
      }),
      this.prisma.registro.findMany({
        where: {
          entrada: { gte: de, lte: ate },
          status: { not: 'cancelado' },
        },
        select: {
          entrada: true,
          valorCobrado: true,
          veiculo: {
            select: { cliente: { select: { id: true, nome: true } } },
          },
        },
      }),
    ]);

    const vagasPorTipo = TIPOS.map((tipo) => {
      const linha = { tipo, total: 0, livre: 0, ocupada: 0, manutencao: 0 };
      for (const g of vagas.filter((v) => v.tipo === tipo)) {
        linha[g.status] += g._count._all;
        linha.total += g._count._all;
      }
      return linha;
    });
    const contarUsuarios = (
      filtro: (g: (typeof usuarios)[number]) => boolean,
    ) => usuarios.filter(filtro).reduce((n, g) => n + g._count._all, 0);
    const { comMovimento, frequentes } = clientesFrequentes(
      visitas.map((v) => ({
        clienteId: v.veiculo.cliente.id,
        nome: v.veiculo.cliente.nome,
        entrada: v.entrada,
        centavos: v.valorCobrado === null ? null : paraCentavos(v.valorCobrado),
      })),
    );

    return {
      de: de.toISOString(),
      ate: ate.toISOString(),
      fuso: query.fuso,
      clientes: { total: clientes, novos: clientesNovos, comMovimento },
      veiculos: {
        total: veiculosPorTipo.reduce((n, g) => n + g._count._all, 0),
        novos: veiculosNovos,
        porTipo: TIPOS.map((tipo) => ({
          tipo,
          total: veiculosPorTipo.find((g) => g.tipo === tipo)?._count._all ?? 0,
        })),
      },
      vagas: {
        total: vagasPorTipo.reduce((n, v) => n + v.total, 0),
        porTipo: vagasPorTipo,
      },
      usuarios: {
        ativos: contarUsuarios((g) => g.ativo),
        inativos: contarUsuarios((g) => !g.ativo),
        administradores: contarUsuarios(
          (g) => g.ativo && g.papel === 'administrador',
        ),
        porteiros: contarUsuarios((g) => g.ativo && g.papel === 'porteiro'),
      },
      clientesFrequentes: frequentes,
    };
  }

  async operacional(query: RelatorioQuery): Promise<RelatorioOperacional> {
    const { de, ate } = this.periodo(query);
    const [registros, vagas, usuarios] = await Promise.all([
      // Tudo que toca o período: entrou até o fim e não saiu antes do início.
      this.prisma.registro.findMany({
        where: {
          entrada: { lte: ate },
          OR: [{ saida: null }, { saida: { gte: de } }],
        },
        select: {
          vagaId: true,
          status: true,
          entrada: true,
          saida: true,
          valorCobrado: true,
          usuarioEntradaId: true,
          usuarioSaidaId: true,
          veiculo: { select: { tipo: true } },
        },
      }),
      this.prisma.vaga.findMany({
        select: { id: true, numero: true, tipo: true },
      }),
      this.prisma.usuario.findMany({ select: { id: true, nome: true } }),
    ]);

    return montarRelatorioOperacional({
      de,
      ate,
      agora: new Date(),
      fuso: query.fuso,
      registros: registros.map((r) => ({
        vagaId: r.vagaId,
        tipo: r.veiculo.tipo,
        status: r.status,
        entrada: r.entrada,
        saida: r.saida,
        centavos: r.valorCobrado === null ? null : paraCentavos(r.valorCobrado),
        usuarioEntradaId: r.usuarioEntradaId,
        usuarioSaidaId: r.usuarioSaidaId,
      })),
      vagas,
      usuarios: new Map(usuarios.map((u) => [u.id, u.nome])),
    });
  }

  async financeiro(query: RelatorioQuery): Promise<RelatorioFinanceiro> {
    const { de, ate } = this.periodo(query);
    const anterior = periodoAnterior(de, ate);

    const [saidas, mensalidades, somaAnterior, abertos, precos] =
      await Promise.all([
        this.prisma.registro.findMany({
          where: { status: 'finalizado', saida: { gte: de, lte: ate } },
          select: {
            id: true,
            entrada: true,
            saida: true,
            valorCobrado: true,
            veiculo: {
              select: {
                placa: true,
                tipo: true,
                cliente: { select: { nome: true } },
              },
            },
            usuarioSaida: { select: { id: true, nome: true } },
          },
        }),
        this.prisma.mensalidade.aggregate({
          where: { pagoEm: { gte: de, lte: ate } },
          _sum: { valor: true },
          _count: { _all: true },
        }),
        this.prisma.registro.aggregate({
          where: {
            status: 'finalizado',
            saida: { gte: anterior.de, lte: anterior.ate },
          },
          _sum: { valorCobrado: true },
          _count: { _all: true },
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

    return montarRelatorioFinanceiro({
      de,
      ate,
      agora: new Date(),
      fuso: query.fuso,
      saidas: saidas.map((s) => ({
        registroId: s.id,
        placa: s.veiculo.placa,
        cliente: s.veiculo.cliente.nome,
        tipo: s.veiculo.tipo,
        entrada: s.entrada,
        // Registro finalizado sempre tem saída e quem a registrou.
        saida: s.saida!,
        centavos: paraCentavos(s.valorCobrado ?? 0),
        operador: s.usuarioSaida ?? { id: '-', nome: 'Desconhecido' },
      })),
      mensalidades: {
        pagamentos: mensalidades._count._all,
        centavos: paraCentavos(mensalidades._sum.valor ?? 0),
      },
      anterior: {
        ...anterior,
        centavos: paraCentavos(somaAnterior._sum.valorCobrado ?? 0),
        saidas: somaAnterior._count._all,
      },
      abertos: abertos.map((a) => ({
        entrada: a.entrada,
        tipo: a.veiculo.tipo,
        mensalista: a.contratoId !== null,
      })),
      precos,
    });
  }

  private periodo(query: RelatorioQuery): { de: Date; ate: Date } {
    const de = new Date(query.de);
    const ate = new Date(query.ate);
    validarPeriodo(de, ate);
    return { de, ate };
  }
}
