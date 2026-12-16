// Caixa (turno) aberto do operador logado, compartilhado entre as telas:
// o diálogo de saída e a tela de turnos veem o mesmo estado.

import { computed, ref } from 'vue'
import { caixasApi } from '../services/recursos'
import type { TurnoCaixa } from '../types'

const caixa = ref<TurnoCaixa | null>(null)
/** `false` até a primeira consulta terminar. */
const carregado = ref(false)

export function useMeuCaixa() {
  async function carregar(): Promise<TurnoCaixa | null> {
    caixa.value = await caixasApi.atual()
    carregado.value = true
    return caixa.value
  }

  async function abrir(fundoTroco: number): Promise<TurnoCaixa> {
    caixa.value = await caixasApi.abrir(fundoTroco)
    carregado.value = true
    return caixa.value
  }


  /** Ao sair do sistema: o próximo usuário consulta de novo. */
  function limpar() {
    caixa.value = null
    carregado.value = false
  }

  return {
    caixa: computed(() => caixa.value),
    carregado: computed(() => carregado.value),
    carregar,
    abrir,
    limpar,
  }
}
