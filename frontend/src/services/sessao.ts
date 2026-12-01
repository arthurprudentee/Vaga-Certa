// Guarda o token e o usuário logado no navegador, para sobreviver a recargas da página.

import type { PapelUsuario } from '../types'

export interface UsuarioSessao {
  id: string
  nome: string
  email: string
  papel: PapelUsuario
}

const CHAVE_TOKEN = 'vagacerta.token'
const CHAVE_USUARIO = 'vagacerta.usuario'

export function lerToken(): string | null {
  return localStorage.getItem(CHAVE_TOKEN)
}

export function lerUsuario(): UsuarioSessao | null {
  const bruto = localStorage.getItem(CHAVE_USUARIO)
  if (!bruto) return null
  try {
    return JSON.parse(bruto) as UsuarioSessao
  } catch {
    return null
  }
}

export function salvarSessao(token: string, usuario: UsuarioSessao): void {
  localStorage.setItem(CHAVE_TOKEN, token)
  localStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario))
}

export function limparSessao(): void {
  localStorage.removeItem(CHAVE_TOKEN)
  localStorage.removeItem(CHAVE_USUARIO)
}
