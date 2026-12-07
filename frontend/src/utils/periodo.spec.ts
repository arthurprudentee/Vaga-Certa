import { describe, expect, it } from 'vitest'
import { atalhoDosDias, diasDoAtalho, diasNoPeriodo, intervaloDosDias } from './periodo'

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

describe('atalhos de período', () => {
  const hoje = new Date(2026, 2, 3, 15, 30) // 03/03/2026, à tarde
  const dias = (p: { inicio: Date; fim: Date }) => [p.inicio.toLocaleDateString('pt-BR'), p.fim.toLocaleDateString('pt-BR')]

  it('hoje, ontem e últimos 7 dias (atravessando o mês)', () => {
    expect(dias(diasDoAtalho('hoje', hoje))).toEqual(['03/03/2026', '03/03/2026'])
    expect(dias(diasDoAtalho('ontem', hoje))).toEqual(['02/03/2026', '02/03/2026'])
    expect(dias(diasDoAtalho('7dias', hoje))).toEqual(['25/02/2026', '03/03/2026'])
  })

  it('este mês e mês passado (fevereiro de 28 dias; virada de ano)', () => {
    expect(dias(diasDoAtalho('mes', hoje))).toEqual(['01/03/2026', '03/03/2026'])
    expect(dias(diasDoAtalho('mesPassado', hoje))).toEqual(['01/02/2026', '28/02/2026'])
    expect(dias(diasDoAtalho('mesPassado', new Date(2026, 0, 10)))).toEqual(['01/12/2025', '31/12/2025'])
  })

  it('reconhece o atalho dos dias escolhidos (ou nenhum)', () => {
    const { inicio, fim } = diasDoAtalho('7dias', hoje)
    expect(atalhoDosDias(inicio, fim, hoje)).toBe('7dias')
    expect(atalhoDosDias(new Date(2026, 1, 10), new Date(2026, 1, 12), hoje)).toBeNull()
    expect(atalhoDosDias(null, fim, hoje)).toBeNull()
  })

  it('conta os dias incluindo o inicial e o final', () => {
    expect(diasNoPeriodo(new Date(2026, 2, 3), new Date(2026, 2, 3))).toBe(1)
    expect(diasNoPeriodo(new Date(2026, 0, 1), new Date(2026, 11, 31))).toBe(365)
  })
})
