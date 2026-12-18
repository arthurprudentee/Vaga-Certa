import { describe, expect, it } from 'vitest'
import { inicioDoDia, mesesEmAberto, mesesPagos, somarMeses, vencimentoDepoisDe } from './mensalistas'

// Datas locais (fuso do navegador/processo de teste), como a tela usa.
const dia = (ano: number, mes: number, d: number) => new Date(ano, mes - 1, d)
const contrato = (inicio: Date, pagoAte: Date) => ({
  inicio: inicio.toISOString(),
  pagoAte: pagoAte.toISOString(),
})

describe('somarMeses', () => {
  it('mantém o dia; dia 31 vira o último dia dos meses curtos', () => {
    expect(somarMeses(dia(2026, 12, 17), 1)).toEqual(dia(2027, 1, 17))
    expect(somarMeses(dia(2027, 1, 31), 1)).toEqual(dia(2027, 2, 28))
    expect(somarMeses(dia(2027, 1, 31), 2)).toEqual(dia(2027, 3, 31))
  })
})

describe('inicioDoDia', () => {
  it('meia-noite local do dia escolhido', () => {
    expect(new Date(inicioDoDia(new Date(2026, 11, 17, 15, 30)))).toEqual(dia(2026, 12, 17))
  })
})

describe('meses pagos, próximo vencimento e meses em aberto', () => {
  const inicio = dia(2026, 10, 31)
  const c = contrato(inicio, dia(2027, 2, 28)) // 4 meses pagos

  it('conta os meses já pagos pela diferença de calendário', () => {
    expect(mesesPagos(c)).toBe(4)
    expect(mesesPagos(contrato(inicio, inicio))).toBe(0)
  })

  it('o vencimento continua ancorado no dia do início', () => {
    expect(vencimentoDepoisDe(c, 1)).toEqual(dia(2027, 3, 31))
  })

  it('meses em aberto: 0 antes do vencimento; conta cada mês vencido', () => {
    expect(mesesEmAberto(c, dia(2027, 2, 27))).toBe(0)
    expect(mesesEmAberto(c, dia(2027, 2, 28))).toBe(1)
    expect(mesesEmAberto(c, dia(2027, 4, 15))).toBe(2)
  })
})
