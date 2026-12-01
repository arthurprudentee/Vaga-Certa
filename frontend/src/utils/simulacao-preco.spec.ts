import { describe, expect, it } from 'vitest'
import { simularValor } from './simulacao-preco'

// Mesmos casos dos testes do backend (calculo-preco.spec.ts), para garantir que batem.
const CARRO = { primeiraHora: 10, horaAdicional: 5, diariaMaxima: 50, toleranciaMinutos: 15 }
const MOTO = { primeiraHora: 6, horaAdicional: 3, diariaMaxima: 30, toleranciaMinutos: 15 }

describe('simularValor (espelho do backend)', () => {
  it.each([
    [15, 0],
    [16, 10],
    [60, 10],
    [61, 15],
    [150, 20],
    [9 * 60, 50],
    [10 * 60, 50],
    [24 * 60, 50],
    [24 * 60 + 5, 60],
    [48 * 60, 100],
    [72 * 60 + 30, 160],
  ])('carro %i min → R$ %d', (minutos, reais) => {
    expect(simularValor(minutos, CARRO)).toBe(reais)
  })

  it('moto 30h → R$ 51 (mesmo caso do e2e do backend)', () => {
    expect(simularValor(30 * 60, MOTO)).toBe(51)
  })

  it('valores com centavos não sofrem erro de arredondamento', () => {
    expect(simularValor(61, { ...CARRO, primeiraHora: 0.1, horaAdicional: 0.2 })).toBe(0.3)
  })
})
