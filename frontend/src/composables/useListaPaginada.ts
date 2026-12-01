import { onMounted, onUnmounted, ref, watch, type Ref } from 'vue'
import { mensagemDeErro } from '../services/api'
import type { Pagina } from '../types'

export interface ParametrosLista {
  busca: string
  pagina: number
  porPagina: number
}

/**
 * Estado de uma listagem paginada com busca:
 * - a busca espera o usuário parar de digitar (`esperaMs`) e volta para a página 1;
 * - respostas atrasadas de buscas antigas são descartadas.
 */
export function useListaPaginada<T>(
  buscar: (p: ParametrosLista) => Promise<Pagina<T>>,
  { porPagina = 20, esperaMs = 300 } = {},
) {
  const itens = ref([]) as Ref<T[]>
  const total = ref(0)
  const pagina = ref(1)
  const busca = ref('')
  const carregando = ref(false)
  const erro = ref('')

  let ultimaRequisicao = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  async function carregar(): Promise<void> {
    const id = ++ultimaRequisicao
    carregando.value = true
    try {
      const resposta = await buscar({
        busca: busca.value.trim(),
        pagina: pagina.value,
        porPagina,
      })
      if (id !== ultimaRequisicao) return // chegou uma busca mais nova
      itens.value = resposta.itens
      total.value = resposta.total
      erro.value = ''
      // Página ficou vazia (ex.: último item excluído) → volta uma.
      if (resposta.itens.length === 0 && pagina.value > 1) {
        pagina.value--
        return carregar()
      }
    } catch (e) {
      if (id === ultimaRequisicao) erro.value = mensagemDeErro(e)
    } finally {
      if (id === ultimaRequisicao) carregando.value = false
    }
  }

  watch(busca, () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      pagina.value = 1
      void carregar()
    }, esperaMs)
  })

  function irParaPagina(nova: number): void {
    pagina.value = nova
    void carregar()
  }

  onMounted(() => void carregar())
  onUnmounted(() => clearTimeout(timer))

  return { itens, total, pagina, porPagina, busca, carregando, erro, carregar, irParaPagina }
}
