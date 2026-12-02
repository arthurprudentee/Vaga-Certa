import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { TipoVeiculo } from '../types'
import IconeVeiculo from './IconeVeiculo.vue'

const TIPOS: TipoVeiculo[] = ['carro', 'moto', 'van', 'caminhao']

describe('IconeVeiculo', () => {
  it('cada tipo tem um desenho diferente', () => {
    const desenhos = TIPOS.map((tipo) => mount(IconeVeiculo, { props: { tipo } }).find('g').html())
    expect(new Set(desenhos).size).toBe(TIPOS.length)
  })

  it('é decorativo (o nome do tipo vem no texto ao lado) e aceita tamanho', () => {
    const svg = mount(IconeVeiculo, { props: { tipo: 'moto', tamanho: '2rem' } }).find('svg')
    expect(svg.attributes('aria-hidden')).toBe('true')
    expect(svg.attributes('width')).toBe('2rem')
  })
})
