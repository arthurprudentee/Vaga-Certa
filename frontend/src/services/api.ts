// Cliente HTTP da API. Envia o token automaticamente e padroniza os erros.

import { lerToken } from './sessao'

const BASE = import.meta.env.VITE_API_URL ?? '/api'

/** Erro devolvido pela API, com a mensagem pronta para mostrar ao usuário. */
export class ErroApi extends Error {
  /** Código HTTP (0 = não conseguiu falar com o servidor). */
  readonly status: number

  constructor(status: number, mensagem: string) {
    super(mensagem)
    this.name = 'ErroApi'
    this.status = status
  }
}

type Metodo = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

let aoExpirarSessao: () => void = () => {}

/** Registrado pela store de autenticação: chamado quando a API responde 401 com sessão ativa. */
export function definirAoExpirarSessao(callback: () => void): void {
  aoExpirarSessao = callback
}

/** O NestJS devolve `message` como texto ou lista (erros de validação). */
function extrairMensagem(corpo: unknown, status: number): string {
  if (corpo && typeof corpo === 'object' && 'message' in corpo) {
    const { message } = corpo as { message: unknown }
    if (Array.isArray(message)) return message.join('; ')
    if (typeof message === 'string') return message
  }
  if (status === 0) return 'Não foi possível conectar ao servidor'
  return `Erro inesperado (${status})`
}

async function requisicao<T>(metodo: Metodo, caminho: string, corpo?: unknown): Promise<T> {
  const token = lerToken()
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (corpo !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers['Authorization'] = `Bearer ${token}`

  let resposta: Response
  try {
    resposta = await fetch(`${BASE}${caminho}`, {
      method: metodo,
      headers,
      ...(corpo !== undefined && { body: JSON.stringify(corpo) }),
    })
  } catch {
    throw new ErroApi(0, extrairMensagem(null, 0))
  }

  const texto = await resposta.text()
  const dados: unknown = texto ? JSON.parse(texto) : undefined

  if (!resposta.ok) {
    // 401 com token = sessão expirou ou usuário foi desativado.
    if (resposta.status === 401 && token) aoExpirarSessao()
    throw new ErroApi(resposta.status, extrairMensagem(dados, resposta.status))
  }
  return dados as T
}

export const api = {
  get: <T>(caminho: string) => requisicao<T>('GET', caminho),
  post: <T>(caminho: string, corpo?: unknown) => requisicao<T>('POST', caminho, corpo),
  patch: <T>(caminho: string, corpo: unknown) => requisicao<T>('PATCH', caminho, corpo),
  put: <T>(caminho: string, corpo: unknown) => requisicao<T>('PUT', caminho, corpo),
  delete: <T = void>(caminho: string) => requisicao<T>('DELETE', caminho),
}

/** Mensagem amigável para qualquer erro (ErroApi ou inesperado). */
export function mensagemDeErro(erro: unknown): string {
  return erro instanceof Error ? erro.message : 'Erro inesperado'
}
