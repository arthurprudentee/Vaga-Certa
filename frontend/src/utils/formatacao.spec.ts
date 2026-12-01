import { describe, expect, it } from 'vitest'
import {
  formatarCpf,
  formatarDuracao,
  formatarMoeda,
  formatarPlaca,
  formatarTelefone,
} from './formatacao'

describe('formatação', () => {
  it.each([
    [20, 'R$ 20,00'],
    [0, 'R$ 0,00'],
    [1234.5, 'R$ 1.234,50'],
  ])('moeda %d → %s', (valor, esperado) => {
    expect(formatarMoeda(valor)).toBe(esperado)
  })

  it('CPF', () => {
    expect(formatarCpf('52998224725')).toBe('529.982.247-25')
    expect(formatarCpf('123')).toBe('123')
  })

  it('telefone celular e fixo', () => {
    expect(formatarTelefone('11988887777')).toBe('(11) 98888-7777')
    expect(formatarTelefone('1133334444')).toBe('(11) 3333-4444')
    expect(formatarTelefone('999')).toBe('999')
  })

  it('placa antiga ganha hífen; Mercosul fica igual', () => {
    expect(formatarPlaca('ABC1234')).toBe('ABC-1234')
    expect(formatarPlaca('ABC1D23')).toBe('ABC1D23')
  })

  it.each([
    [0, '0min'],
    [45, '45min'],
    [60, '1h'],
    [150, '2h 30min'],
    [1440, '1d'],
    [1530, '1d 1h 30min'],
    [-5, '0min'],
  ])('duração %d min → %s', (minutos, esperado) => {
    expect(formatarDuracao(minutos)).toBe(esperado)
  })
})
