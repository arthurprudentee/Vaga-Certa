import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useMeuCaixa } from '../composables/useMeuCaixa'
import { api, ErroApi } from '../services/api'
import {
  lerToken,
  lerUsuario,
  limparSessao,
  salvarSessao,
  type UsuarioSessao,
} from '../services/sessao'

interface RespostaLogin {
  accessToken: string
  usuario: UsuarioSessao
}

export const useAuthStore = defineStore('auth', () => {
  // Começa com o que estiver salvo no navegador (sobrevive a recargas).
  const usuario = ref<UsuarioSessao | null>(lerToken() ? lerUsuario() : null)

  const logado = computed(() => usuario.value !== null)
  const ehAdmin = computed(() => usuario.value?.papel === 'administrador')

  async function login(email: string, senha: string): Promise<void> {
    const resposta = await api.post<RespostaLogin>('/auth/login', { email, senha })
    salvarSessao(resposta.accessToken, resposta.usuario)
    usuario.value = resposta.usuario
    useMeuCaixa().limpar()
  }

  function logout(): void {
    limparSessao()
    usuario.value = null
    useMeuCaixa().limpar()
  }

  /** Confere com a API se o token salvo ainda vale (e atualiza nome/papel). */
  async function validarSessao(): Promise<void> {
    const token = lerToken()
    if (!token) return logout()
    try {
      const atual = await api.get<UsuarioSessao>('/auth/me')
      salvarSessao(token, atual)
      usuario.value = atual
    } catch (erro) {
      // Só derruba a sessão se a API recusar o token; servidor fora do ar não desloga.
      if (erro instanceof ErroApi && erro.status === 401) logout()
    }
  }

  return { usuario, logado, ehAdmin, login, logout, validarSessao }
})
