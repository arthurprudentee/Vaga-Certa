import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import GraficoBarras from './GraficoBarras.vue'

beforeAll(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  )
})

const montar = () =>
  mount(GraficoBarras, {
    global: { plugins: [PrimeVue] },
    props: {
      categorias: ['08h', '09h', '10h'],
      detalhes: ['Das 08h às 09h', 'Das 09h às 10h', 'Das 10h às 11h'],
      series: [
        { nome: 'Entradas', valores: [2, 4, 0] },
        { nome: 'Saídas', valores: [1, 3, 1] },
      ],
      rotuloCategoria: 'Hora',
      inteiros: true,
    },
  })

describe('GraficoBarras', () => {
  it('altura de cada barra é proporcional ao topo do eixo', () => {
    const barras = montar().findAll('.barra')
    expect(barras).toHaveLength(6)
    // Eixo vai até 4: 2 → 50%, 4 → 100%.
    expect(barras[0].attributes('style')).toContain('height: 50%')
    expect(barras[2].attributes('style')).toContain('height: 100%')
  })

  it('legenda com as duas séries e eixo só com inteiros', () => {
    const w = montar()
    expect(w.findAll('.legenda li').map((l) => l.text())).toEqual(['Entradas', 'Saídas'])
    expect(w.findAll('.eixo-y span').map((s) => s.text())).toEqual(['0', '1', '2', '3', '4'])
  })

  it('foco do teclado na coluna mostra a dica com todos os valores', async () => {
    const w = montar()
    expect(w.find('.dica').exists()).toBe(false)
    await w.findAll('.coluna')[1].trigger('focus')
    const dica = w.find('.dica')
    expect(dica.text()).toContain('Das 09h às 10h')
    expect(dica.findAll('.dica-linha').map((l) => l.text())).toEqual(['4Entradas', '3Saídas'])
    await w.findAll('.coluna')[1].trigger('blur')
    expect(w.find('.dica').exists()).toBe(false)
  })

  it('modo tabela mostra os mesmos números', async () => {
    const w = montar()
    await w.findAll('.p-togglebutton')[1].trigger('click')
    const linhas = w.findAll('tbody tr').map((tr) => tr.findAll('td').map((td) => td.text()))
    expect(linhas).toEqual([
      ['Das 08h às 09h', '2', '1'],
      ['Das 09h às 10h', '4', '3'],
      ['Das 10h às 11h', '0', '1'],
    ])
  })
})
