import { describe, expect, it } from 'vitest'
import { intervaloDosDias } from './periodo'

describe('intervaloDosDias', () => {
  it('sem início → sem filtro', () => {
    expect(intervaloDosDias(null)).toEqual({})
  })

  it('um dia: da meia-noite às 23:59:59.999 no fuso local', () => {
    const { de, ate } = intervaloDosDias(new Date(2026, 11, 3, 15, 30))
    expect(new Date(de!)).toEqual(new Date(2026, 11, 3, 0, 0, 0, 0))
    expect(new Date(ate!)).toEqual(new Date(2026, 11, 3, 23, 59, 59, 999))
  })

  it('vários dias: até o fim do último', () => {
    const { ate } = intervaloDosDias(new Date(2026, 11, 1), new Date(2026, 11, 3))
    expect(new Date(ate!)).toEqual(new Date(2026, 11, 3, 23, 59, 59, 999))
  })
})
