// Relatório financeiro: receita das saídas do período (por dia, tipo, faixa de
// permanência e operador), comparação com o período anterior, maiores cobranças
// e quanto os estacionados agora ainda vão pagar. Função pura; somas em CENTAVOS.

import type { RelatorioFinanceiro, TipoVeiculo } from '../domain';
import { paraReais, type PrecoEmCentavos } from '../registros/calculo-preco';
import {
  estimarAbertos,
  type AbertoParaCaixa,
} from '../registros/resumo-caixa';
import {
  diasDoPeriodo,
  FAIXAS,
  faixaDaPermanencia,
  fracao,
  minutosEntre,
  noFuso,
  TIPOS,
} from './periodo';

export interface SaidaParaFinanceiro {
  registroId: string;
  placa: string;
  cliente: string;
  tipo: TipoVeiculo;
  entrada: Date;
  saida: Date;
  centavos: number;
  operador: { id: string; nome: string };
}

export interface DadosFinanceiro {
  de: Date;
  ate: Date;
  agora: Date;
  fuso: string;
  /** Saídas finalizadas no período. */
  saidas: SaidaParaFinanceiro[];
  /** Mensalidades pagas no período. */
  mensalidades?: { pagamentos: number; centavos: number };
  anterior: { de: Date; ate: Date; centavos: number; saidas: number };
  abertos: AbertoParaCaixa[];
  precos: Map<TipoVeiculo, PrecoEmCentavos>;
}

interface Soma {
  saidas: number;
  centavos: number;
}

const nova = (): Soma => ({ saidas: 0, centavos: 0 });
const somar = (s: Soma, centavos: number) => {
  s.saidas++;
  s.centavos += centavos;
};

export const MAIORES_COBRANCAS = 10;

export function montarRelatorioFinanceiro(
  d: DadosFinanceiro,
): RelatorioFinanceiro {
  const dias = diasDoPeriodo(d.de, d.ate, d.fuso);
  const porDia = new Map(dias.map((dia) => [dia, nova()]));
  const porTipo = new Map(TIPOS.map((t) => [t, { ...nova(), cobradas: 0 }]));
  const porFaixa = new Map(FAIXAS.map((f) => [f, nova()]));
  const porOperador = new Map<string, Soma & { nome: string }>();
  let centavos = 0;
  let semCobranca = 0;

  for (const s of d.saidas) {
    centavos += s.centavos;
    if (s.centavos === 0) semCobranca++;

    const dia = porDia.get(noFuso(s.saida, d.fuso).dia);
    if (dia) somar(dia, s.centavos);

    const tipo = porTipo.get(s.tipo)!;
    somar(tipo, s.centavos);
    if (s.centavos > 0) tipo.cobradas++;

    const faixa = faixaDaPermanencia(
      minutosEntre(s.entrada, s.saida),
      s.centavos,
    );
    somar(porFaixa.get(faixa)!, s.centavos);

    const operador = porOperador.get(s.operador.id) ?? {
      nome: s.operador.nome,
      ...nova(),
    };
    somar(operador, s.centavos);
    porOperador.set(s.operador.id, operador);
  }

  const cobradas = d.saidas.length - semCobranca;
  const ticket = (total: number, n: number) =>
    n ? paraReais(Math.round(total / n)) : 0;

  return {
    de: d.de.toISOString(),
    ate: d.ate.toISOString(),
    fuso: d.fuso,
    receita: paraReais(centavos),
    mensalidades: {
      pagamentos: d.mensalidades?.pagamentos ?? 0,
      receita: paraReais(d.mensalidades?.centavos ?? 0),
    },
    saidas: d.saidas.length,
    saidasSemCobranca: semCobranca,
    ticketMedio: ticket(centavos, cobradas),
    mediaDiaria: ticket(centavos, dias.length),
    periodoAnterior: {
      de: d.anterior.de.toISOString(),
      ate: d.anterior.ate.toISOString(),
      receita: paraReais(d.anterior.centavos),
      saidas: d.anterior.saidas,
      variacao: d.anterior.centavos
        ? Math.round(
            ((centavos - d.anterior.centavos) / d.anterior.centavos) * 10_000,
          ) / 10_000
        : null,
    },
    porDia: [...porDia.entries()].map(([dia, s]) => ({
      dia,
      saidas: s.saidas,
      receita: paraReais(s.centavos),
    })),
    porTipo: TIPOS.map((tipo) => {
      const s = porTipo.get(tipo)!;
      return {
        tipo,
        saidas: s.saidas,
        receita: paraReais(s.centavos),
        ticketMedio: ticket(s.centavos, s.cobradas),
        participacao: fracao(s.centavos, centavos),
      };
    }),
    porFaixa: FAIXAS.map((faixa) => {
      const s = porFaixa.get(faixa)!;
      return { faixa, saidas: s.saidas, receita: paraReais(s.centavos) };
    }),
    porOperador: [...porOperador.entries()]
      .map(([usuarioId, o]) => ({
        usuarioId,
        nome: o.nome,
        saidas: o.saidas,
        receita: paraReais(o.centavos),
      }))
      .sort((a, b) => b.receita - a.receita || a.nome.localeCompare(b.nome)),
    maioresCobrancas: d.saidas
      .filter((s) => s.centavos > 0)
      .sort(
        (a, b) =>
          b.centavos - a.centavos || b.saida.getTime() - a.saida.getTime(),
      )
      .slice(0, MAIORES_COBRANCAS)
      .map((s) => ({
        registroId: s.registroId,
        placa: s.placa,
        cliente: s.cliente,
        entrada: s.entrada.toISOString(),
        saida: s.saida.toISOString(),
        valor: paraReais(s.centavos),
      })),
    aReceber: {
      veiculos: d.abertos.length,
      valorEstimado: paraReais(estimarAbertos(d.abertos, d.agora, d.precos)),
      calculadoEm: d.agora.toISOString(),
    },
  };
}
