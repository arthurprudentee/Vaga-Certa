import { describe, expect, it } from 'vitest'
import { calcularDiferenca, calcularTroco, situacaoDaDiferenca } from './caixa'

describe('calcularTroco', () => {
  it('devolve o troco sem erro de arredondamento', () => {
    expect(calcularTroco(17.5, 20)).toBe(2.5)
    expect(calcularTroco(0.3, 0.5)).toBe(0.2)
    expect(calcularTroco(20, 20)).toBe(0)
  })

  it('valor recebido menor que o valor a cobrar → null', () => {
    expect(calcularTroco(20, 19.99)).toBeNull()
  })
})

describe('diferença do fechamento', () => {
  it('contado − esperado', () => {
    expect(calcularDiferenca(135.5, 137.5)).toBe(2)
    expect(calcularDiferenca(100.1, 100)).toBe(-0.1)
  })

  it('situação: confere, sobra ou falta', () => {
    expect(situacaoDaDiferenca(0)).toBe('confere')
    expect(situacaoDaDiferenca(0.000001)).toBe('confere')
    expect(situacaoDaDiferenca(2)).toBe('sobra')
    expect(situacaoDaDiferenca(-0.1)).toBe('falta')
  })
})
