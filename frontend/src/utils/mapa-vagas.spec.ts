import { describe, expect, it } from 'vitest'
import type { RegistroDetalhado, Vaga } from '../types'
import { contarStatus, filtrarPorTipo, montarMapa } from './mapa-vagas'

const vaga = (id: string, numero: string, extra: Partial<Vaga> = {}): Vaga => ({
  id,
  numero,
  tipo: 'carro',
  status: 'livre',
  ...extra,
})

const registro = (vagaId: string): RegistroDetalhado => ({
  id: `r-${vagaId}`,
  vagaId,
  veiculoId: 'v1',
  entrada: '2026-01-01T10:00:00.000Z',
  status: 'em_aberto',
  usuarioEntradaId: 'u1',
  vaga: { id: vagaId, numero: 'X' },
  veiculo: { id: 'v1', placa: 'ABC1D23', tipo: 'carro' },
  cliente: { id: 'c1', nome: 'Maria' },
})

describe('mapa de vagas', () => {
  const vagas = [
    vaga('1', 'A-10'),
    vaga('2', 'A-2', { status: 'ocupada' }),
    vaga('3', 'M-01', { tipo: 'moto', status: 'manutencao' }),
  ]

  it('ordena por número de forma natural e liga o registro em aberto', () => {
    const mapa = montarMapa(vagas, [registro('2')])
    expect(mapa.map((m) => m.vaga.numero)).toEqual(['A-2', 'A-10', 'M-01'])
    expect(mapa[0]?.registro?.veiculo.placa).toBe('ABC1D23')
    expect(mapa[1]?.registro).toBeUndefined()
  })

  it('filtra por tipo', () => {
    const mapa = montarMapa(vagas, [])
    expect(filtrarPorTipo(mapa, 'moto').map((m) => m.vaga.numero)).toEqual(['M-01'])
    expect(filtrarPorTipo(mapa, null)).toHaveLength(3)
  })

  it('conta por status', () => {
    expect(contarStatus(montarMapa(vagas, []))).toEqual({
      total: 3,
      livre: 1,
      ocupada: 1,
      manutencao: 1,
    })
  })
})
