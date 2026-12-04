import { describe, expect, it } from 'vitest'
import {
  formatarCpf,
  formatarCronometro,
  formatarDuracao,
  formatarMoeda,
  formatarPlaca,
  formatarTelefone,
  mascararCpf,
  mascararTelefone,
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

describe('máscaras progressivas', () => {
  it.each([
    ['', ''],
    ['529', '529'],
    ['5299', '529.9'],
    ['5299822', '529.982.2'],
    ['52998224725', '529.982.247-25'],
    ['529.982.247-25', '529.982.247-25'],
    ['529982247259999', '529.982.247-25'],
    ['abc52', '52'],
  ])('CPF %s → %s', (entrada, esperado) => {
    expect(mascararCpf(entrada)).toBe(esperado)
  })

  it.each([
    ['', ''],
    ['1', '(1'],
    ['11', '(11'],
    ['1198', '(11) 98'],
    ['113333444', '(11) 3333-444'],
    ['1133334444', '(11) 3333-4444'],
    ['11988887777', '(11) 98888-7777'],
    ['(11) 98888-7777', '(11) 98888-7777'],
  ])('telefone %s → %s', (entrada, esperado) => {
    expect(mascararTelefone(entrada)).toBe(esperado)
  })
})

describe('formatarCronometro', () => {
  it.each([
    [0, '00:00:00'],
    [9_000, '00:00:09'],
    [(2 * 3600 + 15 * 60 + 9) * 1000, '02:15:09'],
    [(26 * 3600 + 5 * 60) * 1000, '1d 02:05:00'],
    [-5_000, '00:00:00'],
  ])('%i ms → %s', (ms, esperado) => {
    expect(formatarCronometro(ms)).toBe(esperado)
  })
})
