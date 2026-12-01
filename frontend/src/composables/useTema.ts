import { computed, ref, watch } from 'vue'

/** Escolha do usuário. "sistema" acompanha o modo claro/escuro do computador/celular. */
export type PreferenciaTema = 'claro' | 'escuro' | 'sistema'

const CHAVE = 'vagacerta.tema'
const CLASSE_ESCURO = 'tema-escuro'

function lerPreferencia(): PreferenciaTema {
  const salva = localStorage.getItem(CHAVE)
  return salva === 'claro' || salva === 'escuro' ? salva : 'sistema'
}

// Estado único compartilhado por todo o app.
const preferencia = ref<PreferenciaTema>(lerPreferencia())
const consultaSistema = window.matchMedia('(prefers-color-scheme: dark)')
const sistemaEscuro = ref(consultaSistema.matches)
consultaSistema.addEventListener('change', (e) => (sistemaEscuro.value = e.matches))

const escuro = computed(
  () => preferencia.value === 'escuro' || (preferencia.value === 'sistema' && sistemaEscuro.value),
)

function aplicar(ativo: boolean, animar: boolean): void {
  const html = document.documentElement
  if (animar) {
    html.classList.add('tema-transicao')
    window.setTimeout(() => html.classList.remove('tema-transicao'), 300)
  }
  html.classList.toggle(CLASSE_ESCURO, ativo)
}

aplicar(escuro.value, false)
watch(escuro, (ativo) => aplicar(ativo, true))

export function useTema() {
  function alternar(): void {
    preferencia.value = escuro.value ? 'claro' : 'escuro'
    localStorage.setItem(CHAVE, preferencia.value)
  }

  return { escuro, preferencia, alternar }
}
