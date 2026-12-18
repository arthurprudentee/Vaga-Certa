// Rótulos e contas de datas dos contratos de mensalistas.
// A situação oficial vem da API; aqui só se prevê o vencimento depois de um pagamento.

import type { ContratoMensalista, SituacaoContrato } from '../types'

export const NOMES_SITUACAO: Record<SituacaoContrato, string> = {
  em_dia: 'Em dia',
  carencia: 'Na carência',
  atrasado: 'Atrasado',
  encerrado: 'Encerrado',
}

/** Severidade do PrimeVue (cor) para cada situação. */
export const COR_SITUACAO: Record<SituacaoContrato, 'success' | 'warn' | 'danger' | 'secondary'> = {
  em_dia: 'success',
  carencia: 'warn',
  atrasado: 'danger',
  encerrado: 'secondary',
}

/** ISO → "17/01/2027" no fuso do navegador. */
export function formatarData(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

/** Meia-noite (fuso do navegador) do dia escolhido, em ISO — o início de um contrato. */
export function inicioDoDia(dia: Date): string {
  return new Date(dia.getFullYear(), dia.getMonth(), dia.getDate()).toISOString()
}

/** Soma meses mantendo o dia (ou o último dia do mês, se for mais curto). Mesma regra da API. */
export function somarMeses(data: Date, meses: number): Date {
  const ano = data.getFullYear()
  const mes = data.getMonth() + meses
  const ultimoDia = new Date(ano, mes + 1, 0).getDate()
  const resultado = new Date(data)
  resultado.setFullYear(ano, mes, Math.min(data.getDate(), ultimoDia))
  return resultado
}

/** Quantos meses já foram pagos (a cobertura é sempre `inicio` + N meses). */
export function mesesPagos(c: Pick<ContratoMensalista, 'inicio' | 'pagoAte'>): number {
  const inicio = new Date(c.inicio)
  const pagoAte = new Date(c.pagoAte)
  return (pagoAte.getFullYear() - inicio.getFullYear()) * 12 + pagoAte.getMonth() - inicio.getMonth()
}

/** Novo vencimento se o cliente pagar mais `meses`. */
export function vencimentoDepoisDe(
  c: Pick<ContratoMensalista, 'inicio' | 'pagoAte'>,
  meses: number,
): Date {
  return somarMeses(new Date(c.inicio), mesesPagos(c) + meses)
}

/** Meses vencidos e não pagos em `agora` (0 se ainda estiver no período pago). */
export function mesesEmAberto(c: Pick<ContratoMensalista, 'inicio' | 'pagoAte'>, agora: Date): number {
  let meses = 0
  while (vencimentoDepoisDe(c, meses).getTime() <= agora.getTime()) meses++
  return meses
}
