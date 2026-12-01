import { describe, expect, it } from 'vitest'
import { cpfValido, normalizarPlaca, placaValida } from './documentos'

describe('documentos', () => {
  it.each(['52998224725', '529.982.247-25'])('CPF válido: %s', (cpf) => {
    expect(cpfValido(cpf)).toBe(true)
  })

  it.each(['52998224724', '11111111111', '123', ''])('CPF inválido: %s', (cpf) => {
    expect(cpfValido(cpf)).toBe(false)
  })

  it('normaliza placa', () => {
    expect(normalizarPlaca(' abc-1d23 ')).toBe('ABC1D23')
  })

  it.each([
    ['ABC1234', true],
    ['ABC1D23', true],
    ['AB1234', false],
    ['ABC12345', false],
  ])('placa %s → %s', (placa, esperado) => {
    expect(placaValida(placa)).toBe(esperado)
  })
})
