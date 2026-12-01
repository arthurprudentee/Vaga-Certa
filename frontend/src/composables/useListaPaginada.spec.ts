import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick } from 'vue'
import type { Pagina } from '../types'
import { useListaPaginada, type ParametrosLista } from './useListaPaginada'

/** Monta um componente só para usar o composable (ele depende de onMounted). */
function montar(buscar: (p: ParametrosLista) => Promise<Pagina<string>>) {
  let lista!: ReturnType<typeof useListaPaginada<string>>
  mount(
    defineComponent({
      setup() {
        lista = useListaPaginada(buscar, { porPagina: 2, esperaMs: 300 })
        return () => null
      },
    }),
  )
  return lista
}

const pagina = (itens: string[], total: number): Pagina<string> => ({
  itens,
  total,
  pagina: 1,
  porPagina: 2,
})

describe('useListaPaginada', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
  afterEach(() => vi.useRealTimers())

  it('carrega ao montar', async () => {
    const buscar = vi.fn().mockResolvedValue(pagina(['a', 'b'], 5))
    const lista = montar(buscar)
    await vi.runAllTimersAsync()
    expect(buscar).toHaveBeenCalledWith({ busca: '', pagina: 1, porPagina: 2 })
    expect(lista.itens.value).toEqual(['a', 'b'])
    expect(lista.total.value).toBe(5)
  })

  it('busca espera parar de digitar e volta para a página 1', async () => {
    const buscar = vi.fn().mockResolvedValue(pagina([], 0))
    const lista = montar(buscar)
    await vi.runAllTimersAsync()
    lista.irParaPagina(3)
    await vi.runAllTimersAsync()
    buscar.mockClear()

    lista.busca.value = 'm'
    await nextTick()
    lista.busca.value = 'ma'
    await nextTick()
    lista.busca.value = ' mar '
    await nextTick()
    expect(buscar).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(300)
    expect(buscar).toHaveBeenCalledOnce()
    expect(buscar).toHaveBeenCalledWith({ busca: 'mar', pagina: 1, porPagina: 2 })
  })

  it('descarta resposta atrasada de uma busca antiga', async () => {
    let resolverAntiga!: (p: Pagina<string>) => void
    const buscar = vi
      .fn()
      .mockReturnValueOnce(new Promise((r) => (resolverAntiga = r)))
      .mockResolvedValueOnce(pagina(['novo'], 1))
    const lista = montar(buscar)
    await nextTick()

    void lista.carregar() // segunda busca termina primeiro
    await vi.runAllTimersAsync()
    resolverAntiga(pagina(['antigo'], 1))
    await flushPromises()

    expect(lista.itens.value).toEqual(['novo'])
  })

  it('página que ficou vazia volta para a anterior', async () => {
    const buscar = vi
      .fn()
      .mockResolvedValueOnce(pagina(['a', 'b'], 3)) // ao montar
      .mockResolvedValueOnce(pagina([], 2)) // página 2 ficou vazia
      .mockResolvedValueOnce(pagina(['a', 'b'], 2)) // página 1
    const lista = montar(buscar)
    await vi.runAllTimersAsync()

    lista.irParaPagina(2)
    await vi.runAllTimersAsync()

    expect(lista.pagina.value).toBe(1)
    expect(lista.itens.value).toEqual(['a', 'b'])
  })
})
