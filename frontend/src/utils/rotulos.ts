import type { StatusVaga, TipoVeiculo } from '../types'

export const TIPOS_VEICULO: TipoVeiculo[] = ['carro', 'moto', 'van', 'caminhao']

export const NOMES_TIPO: Record<TipoVeiculo, string> = {
  carro: 'Carro',
  moto: 'Moto',
  van: 'Van',
  caminhao: 'Caminhão',
}

export const NOMES_STATUS_VAGA: Record<StatusVaga, string> = {
  livre: 'Livre',
  ocupada: 'Ocupada',
  manutencao: 'Manutenção',
}

/** Severidade do PrimeVue (cor) para cada status de vaga. */
export const COR_STATUS_VAGA: Record<StatusVaga, 'success' | 'danger' | 'warn'> = {
  livre: 'success',
  ocupada: 'danger',
  manutencao: 'warn',
}
