import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, definirAoExpirarSessao, ErroApi } from './api'
import { limparSessao, salvarSessao } from './sessao'

function responder(status: number, corpo?: unknown) {
  return vi.fn().mockResolvedValue(
    new Response(corpo === undefined ? null : JSON.stringify(corpo), { status }),
  )
}

describe('api', () => {
  beforeEach(() => limparSessao())
  afterEach(() => vi.unstubAllGlobals())

  it('envia o token quando há sessão', async () => {
    salvarSessao('meu-token', { id: '1', nome: 'A', email: 'a@a.com', papel: 'porteiro' })
    const fetch = responder(200, { ok: true })
    vi.stubGlobal('fetch', fetch)

    await expect(api.get('/vagas')).resolves.toEqual({ ok: true })
    const [url, opcoes] = fetch.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/vagas')
    expect((opcoes.headers as Record<string, string>)['Authorization']).toBe('Bearer meu-token')
  })

  it('envia corpo JSON no POST', async () => {
    const fetch = responder(201, { id: 'x' })
    vi.stubGlobal('fetch', fetch)
    await api.post('/clientes', { nome: 'Maria' })
    const [, opcoes] = fetch.mock.calls[0] as [string, RequestInit]
    expect(opcoes.method).toBe('POST')
    expect(opcoes.body).toBe('{"nome":"Maria"}')
  })

  it('resposta 204 sem corpo devolve undefined', async () => {
    vi.stubGlobal('fetch', responder(204))
    await expect(api.delete('/vagas/1')).resolves.toBeUndefined()
  })

  it('junta as mensagens de validação do Nest', async () => {
    vi.stubGlobal('fetch', responder(400, { message: ['cpf inválido', 'telefone inválido'] }))
    await expect(api.post('/clientes', {})).rejects.toMatchObject({
      status: 400,
      message: 'cpf inválido; telefone inválido',
    })
  })

  it('401 com sessão ativa avisa que a sessão expirou', async () => {
    salvarSessao('expirado', { id: '1', nome: 'A', email: 'a@a.com', papel: 'porteiro' })
    const expirou = vi.fn()
    definirAoExpirarSessao(expirou)
    vi.stubGlobal('fetch', responder(401, { message: 'Token inválido ou expirado' }))

    await expect(api.get('/auth/me')).rejects.toBeInstanceOf(ErroApi)
    expect(expirou).toHaveBeenCalledOnce()
  })

  it('401 sem sessão (login errado) não dispara expiração', async () => {
    const expirou = vi.fn()
    definirAoExpirarSessao(expirou)
    vi.stubGlobal('fetch', responder(401, { message: 'Email ou senha inválidos' }))

    await expect(api.post('/auth/login', {})).rejects.toThrow('Email ou senha inválidos')
    expect(expirou).not.toHaveBeenCalled()
  })

  it('servidor fora do ar vira mensagem amigável', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(api.get('/health')).rejects.toMatchObject({
      status: 0,
      message: 'Não foi possível conectar ao servidor',
    })
  })
})
