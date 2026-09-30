export type PapelUsuario = 'administrador' | 'porteiro' | 'cliente';
export type StatusVaga = 'livre' | 'ocupada' | 'manutencao';
export type TipoVaga = 'carro' | 'moto' | 'van' | 'caminhao';
export type TipoVeiculo = 'carro' | 'moto' | 'van' | 'caminhao';
export type StatusRegistro = 'em_aberto' | 'finalizado' | 'cancelado';

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  papel: PapelUsuario;
  ativo: boolean;
  criadoEm: string;
}

export interface Vaga {
  id: string;
  numero: string;
  status: StatusVaga;
  tipo: TipoVaga;
  observacoes?: string;
}

export interface Veiculo {
  id: string;
  placa: string;
  modelo?: string;
  cor?: string;
  tipo: TipoVeiculo;
}

export interface RegistroEstacionamento {
  id: string;
  vagaId: string;
  veiculoId: string;
  entrada: string;
  saida?: string;
  status: StatusRegistro;
  valorCobrado?: number;
}
