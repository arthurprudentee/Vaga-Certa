// Mesma regra do backend (backend/src/registros/calculo-preco.ts), usada para mostrar
// exemplos na tela de preços e o valor "até agora" das vagas ocupadas.
// O valor cobrado de verdade é sempre o calculado pelo backend na saída.

import type { TabelaPreco } from '../types'

const MINUTOS_POR_DIA = 24 * 60

/** Valor em reais para uma permanência de `minutos`, com a tabela informada. */
export function simularValor(minutos: number, preco: Omit<TabelaPreco, 'tipo'>): number {
  const c = (reais: number) => Math.round(reais * 100)
  if (minutos <= preco.toleranciaMinutos) return 0

  const periodo = (m: number) => {
    if (m <= 0) return 0
    const horas = Math.ceil(m / 60)
    return Math.min(c(preco.primeiraHora) + (horas - 1) * c(preco.horaAdicional), c(preco.diariaMaxima))
  }
  const dias = Math.floor(minutos / MINUTOS_POR_DIA)
  const centavos = dias * c(preco.diariaMaxima) + periodo(minutos % MINUTOS_POR_DIA)
  return centavos / 100
}

/**
 * Quanto o veículo pagaria se saísse no instante `agora` (ms).
 * Arredonda os minutos para cima, como o backend: 15 min e 1 s já passou da tolerância.
 */
export function valorAteAgora(
  entradaIso: string,
  agora: number,
  preco: Omit<TabelaPreco, 'tipo'>,
): number {
  const minutos = Math.ceil(Math.max(0, agora - new Date(entradaIso).getTime()) / 60_000)
  return simularValor(minutos, preco)
}

/** Permanências usadas como exemplo na tela de preços. */
export const EXEMPLOS_PERMANENCIA = [
  { rotulo: '10 min', minutos: 10 },
  { rotulo: '1h', minutos: 60 },
  { rotulo: '2h30', minutos: 150 },
  { rotulo: '12h', minutos: 720 },
  { rotulo: '30h', minutos: 1800 },
]
