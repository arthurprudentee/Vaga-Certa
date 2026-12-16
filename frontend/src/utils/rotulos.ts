import type { FormaPagamento, StatusVaga, TipoVeiculo } from '../types'

export const FORMAS_PAGAMENTO: FormaPagamento[] = ['dinheiro', 'pix', 'debito', 'credito']

export const NOMES_FORMA: Record<FormaPagamento, string> = {
  dinheiro: 'Dinheiro',
  pix: 'Pix',
  debito: 'Débito',
  credito: 'Crédito',
}

export const ICONES_FORMA: Record<FormaPagamento, string> = {
  dinheiro: 'pi pi-money-bill',
  pix: 'pi pi-qrcode',
  debito: 'pi pi-credit-card',
  credito: 'pi pi-credit-card',
}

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
