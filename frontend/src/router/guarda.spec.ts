import { describe, expect, it } from 'vitest'
import type { RouteMeta } from 'vue-router'
import { decidirNavegacao } from './guarda'

const rota = (name: string, meta: RouteMeta = {}, fullPath = `/${name}`) => ({
  name,
  meta,
  fullPath,
})

describe('decidirNavegacao', () => {
  it('rota pública é liberada para visitante', () => {
    expect(decidirNavegacao(rota('login', { publica: true }), null)).toBe(true)
  })

  it('usuário logado que abre /login vai para o painel', () => {
    expect(decidirNavegacao(rota('login', { publica: true }), 'porteiro')).toEqual({
      name: 'painel',
    })
  })

  it('visitante em rota protegida vai para o login, lembrando o destino', () => {
    expect(decidirNavegacao(rota('clientes', {}, '/clientes?busca=ana'), null)).toEqual({
      name: 'login',
      query: { voltar: '/clientes?busca=ana' },
    })
  })

  it('porteiro em rota de admin volta para o painel', () => {
    expect(
      decidirNavegacao(rota('usuarios', { papeis: ['administrador'] }), 'porteiro'),
    ).toEqual({ name: 'painel' })
  })

  it('admin acessa rota de admin', () => {
    expect(
      decidirNavegacao(rota('usuarios', { papeis: ['administrador'] }), 'administrador'),
    ).toBe(true)
  })

  it('qualquer logado acessa rota sem restrição de papel', () => {
    expect(decidirNavegacao(rota('clientes'), 'porteiro')).toBe(true)
  })
})
