import { describe, expect, it } from 'vitest'
import { gerarCsv } from './csv'

describe('gerarCsv', () => {
  it('usa ";" como separador e vírgula decimal', () => {
    expect(
      gerarCsv({
        colunas: ['Tipo', 'Saídas', 'Receita'],
        linhas: [
          ['Carro', 3, 45.5],
          ['Moto', 0, 0],
        ],
      }),
    ).toBe('Tipo;Saídas;Receita\r\nCarro;3;45,5\r\nMoto;0;0')
  })

  it('protege textos com separador, aspas ou quebra de linha; vazio para nulo', () => {
    expect(
      gerarCsv({ colunas: ['A', 'B', 'C'], linhas: [['x;y', 'diz "oi"', null]] }),
    ).toBe('A;B;C\r\n"x;y";"diz ""oi""";')
  })
})
