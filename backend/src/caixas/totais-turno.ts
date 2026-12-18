// Somas por forma de pagamento e totais de um turno de caixa.
// Funções puras (sem banco), para serem testadas isoladamente. Somas em CENTAVOS.

import type { FormaPagamento, TotaisTurno, TotalCaixa } from '../domain';
import { paraReais } from '../registros/calculo-preco';

export const FORMAS_PAGAMENTO: FormaPagamento[] = [
  'dinheiro',
  'pix',
  'debito',
  'credito',
];

export interface SaidaComForma {
  /** Valor cobrado em centavos. */
  centavos: number;
  /** `null` nas saídas sem cobrança (e nas antigas, de antes das formas de pagamento). */
  forma: FormaPagamento | null;
}

/** Saídas e centavos de cada forma de pagamento (as 4 sempre presentes). */
export function somarPorForma(
  saidas: SaidaComForma[],
): Map<FormaPagamento, { saidas: number; centavos: number }> {
  const porForma = new Map(
    FORMAS_PAGAMENTO.map((f) => [f, { saidas: 0, centavos: 0 }]),
  );
  for (const s of saidas) {
    if (!s.forma || s.centavos === 0) continue;
    const acc = porForma.get(s.forma)!;
    acc.saidas++;
    acc.centavos += s.centavos;
  }
  return porForma;
}

/** Lista as 4 formas em reais, na ordem de FORMAS_PAGAMENTO. */
export function listarPorForma(
  saidas: SaidaComForma[],
): (TotalCaixa & { forma: FormaPagamento })[] {
  const porForma = somarPorForma(saidas);
  return FORMAS_PAGAMENTO.map((forma) => {
    const { saidas: qtd, centavos } = porForma.get(forma)!;
    return { forma, saidas: qtd, total: paraReais(centavos) };
  });
}

export interface DadosTurno {
  fundoTrocoCentavos: number;
  saidas: SaidaComForma[];
  /** Mensalidades recebidas no turno (sempre têm forma de pagamento). */
  mensalidades?: SaidaComForma[];
  /** Só no caixa fechado. */
  dinheiroContadoCentavos?: number;
}

export function calcularTotaisTurno(dados: DadosTurno): TotaisTurno {
  const mensalidades = dados.mensalidades ?? [];
  // Para a gaveta, saída e mensalidade são iguais: dinheiro que entrou por uma forma.
  const lancamentos = [...dados.saidas, ...mensalidades];
  const porForma = somarPorForma(lancamentos);
  let recebidoCentavos = 0;
  for (const { centavos } of porForma.values()) recebidoCentavos += centavos;
  const esperadoCentavos =
    dados.fundoTrocoCentavos + porForma.get('dinheiro')!.centavos;
  const mensalidadesCentavos = mensalidades.reduce(
    (soma, m) => soma + m.centavos,
    0,
  );

  return {
    saidas: dados.saidas.length,
    saidasSemCobranca: dados.saidas.filter((s) => s.centavos === 0).length,
    mensalidades: {
      saidas: mensalidades.length,
      total: paraReais(mensalidadesCentavos),
    },
    recebido: paraReais(recebidoCentavos),
    porForma: listarPorForma(lancamentos),
    dinheiroEsperado: paraReais(esperadoCentavos),
    ...(dados.dinheiroContadoCentavos !== undefined && {
      diferenca: paraReais(dados.dinheiroContadoCentavos - esperadoCentavos),
    }),
  };
}
