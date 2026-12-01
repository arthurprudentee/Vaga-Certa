import { onMounted, onUnmounted, ref, type Ref } from 'vue'

/** `true` em telas estreitas (celular). Atualiza ao girar/redimensionar. */
export function useTelaPequena(larguraMaxima = 768): Ref<boolean> {
  const consulta = window.matchMedia(`(max-width: ${larguraMaxima}px)`)
  const pequena = ref(consulta.matches)
  const atualizar = (e: MediaQueryListEvent) => (pequena.value = e.matches)
  onMounted(() => consulta.addEventListener('change', atualizar))
  onUnmounted(() => consulta.removeEventListener('change', atualizar))
  return pequena
}

/** Data/hora atual que se atualiza sozinha (para mostrar "há quanto tempo"). */
export function useAgora(intervaloMs = 30_000): Ref<number> {
  const agora = ref(Date.now())
  let timer: ReturnType<typeof setInterval> | undefined
  onMounted(() => (timer = setInterval(() => (agora.value = Date.now()), intervaloMs)))
  onUnmounted(() => clearInterval(timer))
  return agora
}

/** Executa `acao` agora e a cada `intervaloMs`, pausando com a aba em segundo plano. */
export function useAtualizacaoPeriodica(acao: () => unknown, intervaloMs: number): void {
  let timer: ReturnType<typeof setInterval> | undefined
  const iniciar = () => {
    clearInterval(timer)
    timer = setInterval(() => {
      if (document.visibilityState === 'visible') void acao()
    }, intervaloMs)
  }
  const aoVoltar = () => {
    if (document.visibilityState === 'visible') void acao()
  }
  onMounted(() => {
    void acao()
    iniciar()
    document.addEventListener('visibilitychange', aoVoltar)
  })
  onUnmounted(() => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', aoVoltar)
  })
}

/** Minutos entre um instante ISO e agora. */
export function minutosDesde(iso: string, agora: number): number {
  return Math.max(0, Math.floor((agora - new Date(iso).getTime()) / 60_000))
}
