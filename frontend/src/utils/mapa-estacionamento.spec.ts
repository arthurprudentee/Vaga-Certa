import { describe, expect, it } from 'vitest'
import type { CelulaMapa, Vaga } from '../types'
import {
  aplicar,
  mapaConfigurado,
  mesmoMapa,
  posicionarRestantes,
  redimensionar,
  vagasForaDoMapa,
} from './mapa-estacionamento'

const vaga = (id: string, numero: string): Vaga => ({ id, numero, tipo: 'carro', status: 'livre' })
const V = [vaga('a', 'A-1'), vaga('b', 'A-2'), vaga('c', 'A-10')]
const ondeEsta = (celulas: CelulaMapa[], vagaId: string) => {
  const c = celulas.find((x) => x.vagaId === vagaId)
  return c ? [c.linha, c.coluna] : null
}

describe('aplicar', () => {
  it('pinta corredor, entrada e saída; apagar esvazia', () => {
    let m: CelulaMapa[] = []
    m = aplicar(m, 0, 0, { tipo: 'corredor' })
    m = aplicar(m, 0, 1, { tipo: 'entrada' })
    m = aplicar(m, 0, 2, { tipo: 'saida' })
    expect(m.map((c) => c.tipo)).toEqual(['corredor', 'entrada', 'saida'])
    m = aplicar(m, 0, 1, { tipo: 'apagar' })
    expect(m.map((c) => c.tipo)).toEqual(['corredor', 'saida'])
  })

  it('pintar o mesmo tipo de novo não muda nada', () => {
    const m: CelulaMapa[] = [{ linha: 0, coluna: 0, tipo: 'corredor' }]
    expect(aplicar(m, 0, 0, { tipo: 'corredor' })).toBe(m)
  })

  it('corredor por cima de uma vaga tira a vaga do mapa', () => {
    const m = aplicar([{ linha: 0, coluna: 0, tipo: 'vaga', vagaId: 'a' }], 0, 0, { tipo: 'corredor' })
    expect(m).toEqual([{ linha: 0, coluna: 0, tipo: 'corredor' }])
  })

  it('colocar vaga já posicionada em outro quadro: move', () => {
    const m = aplicar([{ linha: 0, coluna: 0, tipo: 'vaga', vagaId: 'a' }], 1, 2, { tipo: 'vaga', vagaId: 'a' })
    expect(m).toHaveLength(1)
    expect(ondeEsta(m, 'a')).toEqual([1, 2])
  })

  it('colocar vaga onde há outra vaga: as duas trocam de lugar', () => {
    const m = aplicar(
      [
        { linha: 0, coluna: 0, tipo: 'vaga', vagaId: 'a' },
        { linha: 0, coluna: 1, tipo: 'vaga', vagaId: 'b' },
      ],
      0,
      1,
      { tipo: 'vaga', vagaId: 'a' },
    )
    expect(ondeEsta(m, 'a')).toEqual([0, 1])
    expect(ondeEsta(m, 'b')).toEqual([0, 0])
  })

  it('vaga nova (fora do mapa) em quadro de outra vaga: substitui, a outra sai do mapa', () => {
    const m = aplicar([{ linha: 0, coluna: 0, tipo: 'vaga', vagaId: 'a' }], 0, 0, { tipo: 'vaga', vagaId: 'b' })
    expect(m).toEqual([{ linha: 0, coluna: 0, tipo: 'vaga', vagaId: 'b' }])
  })
})

describe('redimensionar', () => {
  it('descarta e conta o que ficou fora', () => {
    const r = redimensionar(
      [
        { linha: 0, coluna: 0, tipo: 'corredor' },
        { linha: 2, coluna: 0, tipo: 'entrada' },
        { linha: 0, coluna: 5, tipo: 'vaga', vagaId: 'a' },
      ],
      2,
      4,
    )
    expect(r.celulas).toEqual([{ linha: 0, coluna: 0, tipo: 'corredor' }])
    expect(r.descartados).toBe(2)
  })
})

describe('vagas fora do mapa e posicionamento automático', () => {
  it('lista as que faltam em ordem natural de número', () => {
    expect(vagasForaDoMapa(V, [{ linha: 0, coluna: 0, tipo: 'vaga', vagaId: 'b' }]).map((v) => v.numero)).toEqual([
      'A-1',
      'A-10',
    ])
  })

  it('preenche quadros vazios linha por linha, pulando os ocupados', () => {
    const r = posicionarRestantes([{ linha: 0, coluna: 0, tipo: 'corredor' }], V, 2, 2)
    expect(ondeEsta(r.celulas, 'a')).toEqual([0, 1])
    expect(ondeEsta(r.celulas, 'b')).toEqual([1, 0])
    expect(ondeEsta(r.celulas, 'c')).toEqual([1, 1])
    expect(r.semEspaco).toBe(0)
  })

  it('avisa quantas não couberam', () => {
    expect(posicionarRestantes([], V, 1, 2).semEspaco).toBe(1)
  })
})

describe('mapaConfigurado e mesmoMapa', () => {
  it('configurado só com ao menos uma vaga', () => {
    expect(mapaConfigurado(null)).toBe(false)
    expect(mapaConfigurado({ linhas: 2, colunas: 2, celulas: [{ linha: 0, coluna: 0, tipo: 'corredor' }] })).toBe(false)
    expect(mapaConfigurado({ linhas: 2, colunas: 2, celulas: [{ linha: 0, coluna: 0, tipo: 'vaga', vagaId: 'a' }] })).toBe(true)
  })

  it('ordem dos quadros não importa; posição e tamanho sim', () => {
    const a = { linha: 0, coluna: 0, tipo: 'corredor' as const }
    const b = { linha: 1, coluna: 1, tipo: 'saida' as const }
    expect(mesmoMapa({ linhas: 2, colunas: 2, celulas: [a, b] }, { linhas: 2, colunas: 2, celulas: [b, a] })).toBe(true)
    expect(mesmoMapa({ linhas: 2, colunas: 2, celulas: [a] }, { linhas: 3, colunas: 2, celulas: [a] })).toBe(false)
  })
})
