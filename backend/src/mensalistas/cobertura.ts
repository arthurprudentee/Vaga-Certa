// Regras de cobertura dos mensalistas. Funções puras (sem banco), testadas isoladamente.
//
// - O contrato começa em `inicio`; cada mensalidade paga estende a cobertura em N meses.
// - Os vencimentos ficam sempre ancorados no dia de `inicio` (dia 31 vira o último dia
//   dos meses mais curtos, sem "escorregar" nos meses seguintes).
// - Depois do vencimento há `carenciaDias` de tolerância; passado isso, o veículo paga
//   como avulso até a mensalidade ser quitada.

import type { SituacaoContrato } from '../domain';

const MS_POR_DIA = 86_400_000;

/**
 * Soma meses mantendo o dia do mês (ou o último dia, se o mês for mais curto) e o horário.
 * Usa o calendário UTC: como o Brasil não tem horário de verão, meia-noite local continua
 * meia-noite local.
 */
export function somarMeses(data: Date, meses: number): Date {
  const ano = data.getUTCFullYear();
  const mes = data.getUTCMonth() + meses;
  const ultimoDia = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const resultado = new Date(data);
  resultado.setUTCFullYear(ano, mes, Math.min(data.getUTCDate(), ultimoDia));
  return resultado;
}

/** Fim da cobertura: `inicio` + total de meses já pagos (igual a `inicio` sem pagamentos). */
export function calcularPagoAte(inicio: Date, mesesPagos: number): Date {
  return somarMeses(inicio, mesesPagos);
}

export interface DadosSituacao {
  /** Fim da cobertura paga (o vencimento). */
  pagoAte: Date;
  carenciaDias: number;
  encerradoEm: Date | null;
}

/** Fim da carência: `pagoAte` + `carenciaDias` dias. */
export function fimDaCarencia(pagoAte: Date, carenciaDias: number): Date {
  return new Date(pagoAte.getTime() + carenciaDias * MS_POR_DIA);
}

/** Situação do contrato no instante `agora`. */
export function situacaoContrato(
  dados: DadosSituacao,
  agora: Date,
): SituacaoContrato {
  // Encerrado vale mais que qualquer data (mesmo com meses ainda pagos).
  if (dados.encerradoEm) return 'encerrado';
  const instante = agora.getTime();
  // pagoAte é exclusivo: no instante do vencimento já começa a carência.
  if (instante < dados.pagoAte.getTime()) return 'em_dia';
  // Com carência zero, o fim da carência é o próprio vencimento: vence e já atrasa.
  if (instante < fimDaCarencia(dados.pagoAte, dados.carenciaDias).getTime()) {
    return 'carencia';
  }
  return 'atrasado';
}

/** Mensalista entra e sai sem cobrança enquanto estiver em dia ou na carência. */
export function isento(situacao: SituacaoContrato): boolean {
  return situacao === 'em_dia' || situacao === 'carencia';
}
