import { describe, expect, it } from 'vitest'
import {
  diaDaSemana,
  formatarDia,
  formatarHora,
  formatarPercentual,
  formatarVariacao,
  marcasDoEixo,
} from './relatorios'

describe('formatação dos relatórios', () => {
  it('percentual com até 1 casa', () => {
    expect(formatarPercentual(0.4567)).toBe('45,7%')
    expect(formatarPercentual(0)).toBe('0%')
    expect(formatarPercentual(1)).toBe('100%')
  })

  it('variação com sinal; nula vira traço', () => {
    expect(formatarVariacao(0.125)).toBe('+12,5%')
    expect(formatarVariacao(-0.3)).toBe('−30%')
    expect(formatarVariacao(0)).toBe('0%')
    expect(formatarVariacao(null)).toBe('—')
  })

  it('dia, dia da semana e hora', () => {
    expect(formatarDia('2026-12-09')).toBe('09/12')
    expect(formatarDia('2026-12-09', true)).toBe('09/12/2026')
    expect(diaDaSemana('2026-12-09')).toBe('qua')
    expect(formatarHora(8)).toBe('08h')
  })
})

describe('marcasDoEixo', () => {
  it.each([
    [37, [0, 10, 20, 30, 40]],
    [3, [0, 1, 2, 3]],
    [1, [0, 0.5, 1]],
    [450.5, [0, 200, 400, 600]],
    [0, [0, 1]],
  ])('máximo %d → %j', (maximo, esperado) => {
    expect(marcasDoEixo(maximo)).toEqual(esperado)
  })
})

describe('marcasDoEixo com passo mínimo (contagens)', () => {
  it('não cria marcas fracionárias', () => {
    expect(marcasDoEixo(2, 4, 1)).toEqual([0, 1, 2])
    expect(marcasDoEixo(1, 4, 1)).toEqual([0, 1])
    expect(marcasDoEixo(0, 4, 1)).toEqual([0, 1])
    expect(marcasDoEixo(37, 4, 1)).toEqual([0, 10, 20, 30, 40])
  })
})
