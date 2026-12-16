// Contas do caixa feitas na tela (em centavos, para não errar arredondamento).

const centavos = (reais: number) => Math.round(reais * 100)

/** Troco a devolver; `null` se o valor recebido não cobre o valor a cobrar. */
export function calcularTroco(valor: number, recebido: number): number | null {
  const troco = centavos(recebido) - centavos(valor)
  return troco < 0 ? null : troco / 100
}

/** Contado − esperado, em reais (positivo = sobra, negativo = falta). */
export function calcularDiferenca(esperado: number, contado: number): number {
  return (centavos(contado) - centavos(esperado)) / 100
}

export type SituacaoDiferenca = 'confere' | 'sobra' | 'falta'

export function situacaoDaDiferenca(diferenca: number): SituacaoDiferenca {
  if (centavos(diferenca) === 0) return 'confere'
  return diferenca > 0 ? 'sobra' : 'falta'
}

/** Cor do PrimeVue para cada situação da conferência. */
export const COR_DIFERENCA: Record<SituacaoDiferenca, 'success' | 'info' | 'danger'> = {
  confere: 'success',
  sobra: 'info',
  falta: 'danger',
}
