import { computed, ref, watch, type Ref } from 'vue'
import { mensagemDeErro } from '../services/api'
import type { PeriodoRelatorio } from '../services/recursos'
import { diasDoAtalho, diasNoPeriodo, intervaloDosDias } from '../utils/periodo'
import { fusoDoNavegador } from '../utils/relatorios'

/** Limite do servidor para o período dos relatórios. */
export const MAXIMO_DIAS_RELATORIO = 366

// Período compartilhado pelas telas de relatório: trocar de relatório mantém as datas.
// Começa no mês atual.
const inicio = ref<Date | null>(null)
const fim = ref<Date | null>(null)

function garantirPeriodoInicial() {
  if (inicio.value && fim.value) return
  const mes = diasDoAtalho('mes')
  inicio.value = mes.inicio
  fim.value = mes.fim
}

/** Carrega um relatório para o período escolhido e recarrega quando ele muda. */
export function useRelatorio<T>(buscar: (periodo: PeriodoRelatorio) => Promise<T>) {
  garantirPeriodoInicial()

  const dados = ref(null) as Ref<T | null>
  const erro = ref('')
  const carregando = ref(false)

  const longoDemais = computed(
    () => !!inicio.value && !!fim.value && diasNoPeriodo(inicio.value, fim.value) > MAXIMO_DIAS_RELATORIO,
  )

  const periodo = computed<PeriodoRelatorio | null>(() => {
    if (!inicio.value || !fim.value || longoDemais.value) return null
    const { de, ate } = intervaloDosDias(inicio.value, fim.value)
    return de && ate ? { de, ate, fuso: fusoDoNavegador() } : null
  })

  /** "01/12/2026 a 09/12/2026" (ou só um dia). */
  const descricao = computed(() => {
    if (!inicio.value || !fim.value) return ''
    const dia = (d: Date) => d.toLocaleDateString('pt-BR')
    return inicio.value.toDateString() === fim.value.toDateString()
      ? dia(inicio.value)
      : `${dia(inicio.value)} a ${dia(fim.value)}`
  })

  /** Sufixo para nomes de arquivo: "2026-12-01_a_2026-12-09". */
  const sufixoArquivo = computed(() => {
    const iso = (d: Date | null) =>
      d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : ''
    return `${iso(inicio.value)}_a_${iso(fim.value)}`
  })

  // Só a resposta do pedido mais recente vale (a pessoa pode trocar o período no meio).
  let ultimoPedido = 0
  async function carregar() {
    const p = periodo.value
    if (!p) return
    const pedido = ++ultimoPedido
    carregando.value = true
    try {
      const resposta = await buscar(p)
      if (pedido !== ultimoPedido) return
      dados.value = resposta
      erro.value = ''
    } catch (e) {
      if (pedido === ultimoPedido) erro.value = mensagemDeErro(e)
    } finally {
      if (pedido === ultimoPedido) carregando.value = false
    }
  }

  watch(periodo, () => void carregar(), { immediate: true })

  return { inicio, fim, dados, erro, carregando, longoDemais, descricao, sufixoArquivo, carregar }
}
