// Monta o resumo do caixa a partir das saídas do período e dos veículos ainda estacionados.
// Função pura (sem banco), para ser testada isoladamente. Somas em CENTAVOS.

import { listarPorForma } from '../caixas/totais-turno';
import type {
  FormaPagamento,
  ResumoCaixa,
  TipoVeiculo,
  TotalCaixa,
} from '../domain';
import {
  calcularValor,
  paraReais,
  type PrecoEmCentavos,
} from './calculo-preco';

const TIPOS: TipoVeiculo[] = ['carro', 'moto', 'van', 'caminhao'];

export interface SaidaParaCaixa {
  /** Valor cobrado em centavos. */
  centavos: number;
  tipo: TipoVeiculo;
  operador: { id: string; nome: string };
  /** `null` nas saídas sem cobrança. */
  forma: FormaPagamento | null;
}

/** Pagamento de mensalidade recebido no período. */
export interface MensalidadeParaCaixa {
  centavos: number;
  operador: { id: string; nome: string };
  forma: FormaPagamento;
}

export interface AbertoParaCaixa {
  entrada: Date;
  tipo: TipoVeiculo;
  /** Entrou como mensalista: a estimativa conta como isento. */
  mensalista?: boolean;
}

export interface DadosCaixa {
  de: Date;
  ate: Date;
  agora: Date;
  saidas: SaidaParaCaixa[];
  mensalidades?: MensalidadeParaCaixa[];
  cancelamentos: number;
  abertos: AbertoParaCaixa[];
  precos: Map<TipoVeiculo, PrecoEmCentavos>;
}

interface Acumulador {
  saidas: number;
  centavos: number;
}

const paraTotal = (a: Acumulador): TotalCaixa => ({
  saidas: a.saidas,
  total: paraReais(a.centavos),
});

/** Quanto os veículos estacionados pagariam (em centavos) se saíssem em `agora`. */
export function estimarAbertos(
  abertos: AbertoParaCaixa[],
  agora: Date,
  precos: Map<TipoVeiculo, PrecoEmCentavos>,
): number {
  let centavos = 0;
  for (const a of abertos) {
    if (a.mensalista) continue;
    const preco = precos.get(a.tipo);
    if (preco) centavos += calcularValor(a.entrada, agora, preco).centavos;
  }
  return centavos;
}

export function montarResumoCaixa(dados: DadosCaixa): ResumoCaixa {
  const porTipo = new Map<TipoVeiculo, Acumulador>(
    TIPOS.map((t) => [t, { saidas: 0, centavos: 0 }]),
  );
  const porOperador = new Map<string, Acumulador & { nome: string }>();
  const somarAoOperador = (
    quem: { id: string; nome: string },
    centavos: number,
  ) => {
    const operador = porOperador.get(quem.id) ?? {
      nome: quem.nome,
      saidas: 0,
      centavos: 0,
    };
    operador.saidas++;
    operador.centavos += centavos;
    porOperador.set(quem.id, operador);
  };
  let saidasCentavos = 0;
  let semCobranca = 0;

  for (const s of dados.saidas) {
    saidasCentavos += s.centavos;
    if (s.centavos === 0) semCobranca++;

    const tipo = porTipo.get(s.tipo)!;
    tipo.saidas++;
    tipo.centavos += s.centavos;

    somarAoOperador(s.operador, s.centavos);
  }

  const mensalidades = dados.mensalidades ?? [];
  let mensalidadesCentavos = 0;
  for (const m of mensalidades) {
    mensalidadesCentavos += m.centavos;
    somarAoOperador(m.operador, m.centavos);
  }

  const estimadoCentavos = estimarAbertos(
    dados.abertos,
    dados.agora,
    dados.precos,
  );

  const cobradas = dados.saidas.length - semCobranca;
  return {
    de: dados.de.toISOString(),
    ate: dados.ate.toISOString(),
    totalRecebido: paraReais(saidasCentavos + mensalidadesCentavos),
    mensalidades: {
      saidas: mensalidades.length,
      total: paraReais(mensalidadesCentavos),
    },
    saidas: dados.saidas.length,
    saidasSemCobranca: semCobranca,
    ticketMedio: cobradas
      ? paraReais(Math.round(saidasCentavos / cobradas))
      : 0,
    cancelamentos: dados.cancelamentos,
    porTipo: TIPOS.map((tipo) => ({ tipo, ...paraTotal(porTipo.get(tipo)!) })),
    porOperador: [...porOperador.entries()]
      .map(([usuarioId, o]) => ({ usuarioId, nome: o.nome, ...paraTotal(o) }))
      .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome)),
    porForma: listarPorForma([...dados.saidas, ...mensalidades]),
    emAberto: {
      veiculos: dados.abertos.length,
      valorEstimado: paraReais(estimadoCentavos),
      calculadoEm: dados.agora.toISOString(),
    },
  };
}
