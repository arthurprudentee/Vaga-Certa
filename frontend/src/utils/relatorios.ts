// Rótulos e formatações usados nas telas de relatórios.

import type { FaixaPermanencia } from '../types'

export const NOMES_FAIXA: Record<FaixaPermanencia, string> = {
  ate_tolerancia: 'Na tolerância (sem cobrança)',
  ate_1h: 'Até 1 hora',
  '1h_3h': 'De 1 a 3 horas',
  '3h_6h': 'De 3 a 6 horas',
  '6h_12h': 'De 6 a 12 horas',
  '12h_24h': 'De 12 a 24 horas',
  mais_24h: 'Mais de 24 horas',
}

const percentual = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 })

/** 0.4567 → "45,7%" */
export function formatarPercentual(fracao: number): string {
  return percentual.format(fracao).replace(/ /g, ' ')
}

/** 0.125 → "+12,5%"; -0.3 → "−30%"; null → "—" */
export function formatarVariacao(variacao: number | null): string {
  if (variacao === null) return '—'
  const texto = formatarPercentual(Math.abs(variacao))
  if (variacao > 0) return `+${texto}`
  if (variacao < 0) return `−${texto}`
  return texto
}

/** "2026-12-09" → "09/12"; com ano: "09/12/2026" */
export function formatarDia(dia: string, comAno = false): string {
  const [ano, mes, d] = dia.split('-')
  return comAno ? `${d}/${mes}/${ano}` : `${d}/${mes}`
}

/** "2026-12-09" → "qua" */
export function diaDaSemana(dia: string): string {
  const [ano, mes, d] = dia.split('-').map(Number)
  return new Date(ano, mes - 1, d).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')
}

/** 8 → "08h" */
export const formatarHora = (hora: number): string => `${String(hora).padStart(2, '0')}h`

/** Fuso do navegador (IANA), para o servidor separar os dias e horas como a pessoa vê. */
export function fusoDoNavegador(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo'
}

/**
 * Marcas do eixo vertical de um gráfico de barras: começam em 0, passo "redondo"
 * (1, 2 ou 5 × 10ⁿ, nunca menor que `passoMinimo`) e a última cobre o maior valor.
 * Ex.: 37 → [0, 10, 20, 30, 40]. Para contagens, use `passoMinimo = 1`.
 */
export function marcasDoEixo(maximo: number, divisoes = 4, passoMinimo = 0): number[] {
  if (!(maximo > 0)) return [0, Math.max(1, passoMinimo)]
  const bruto = maximo / divisoes
  const potencia = 10 ** Math.floor(Math.log10(bruto))
  const fator = bruto / potencia
  const passo = Math.max(passoMinimo, (fator <= 1 ? 1 : fator <= 2 ? 2 : fator <= 5 ? 5 : 10) * potencia)
  const marcas: number[] = []
  for (let i = 0; marcas.length === 0 || marcas[marcas.length - 1] < maximo; i++) {
    marcas.push(Number((i * passo).toPrecision(12)))
  }
  return marcas
}
