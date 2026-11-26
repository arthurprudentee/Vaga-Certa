// Tipos do domínio no formato trafegado pela API (datas como string ISO).
// Mantenha em sincronia com frontend/src/types/index.ts e com prisma/schema.prisma.

export type PapelUsuario = 'administrador' | 'porteiro';
export type TipoVeiculo = 'carro' | 'moto' | 'van' | 'caminhao';
export type StatusVaga = 'livre' | 'ocupada' | 'manutencao';
export type StatusRegistro = 'em_aberto' | 'finalizado' | 'cancelado';

/** Quem opera o sistema (tem login). */
export interface Usuario {
  id: string;
  nome: string;
  email: string;
  papel: PapelUsuario;
  ativo: boolean;
  criadoEm: string;
}

/** Dono dos veículos (não tem login). */
export interface Cliente {
  id: string;
  nome: string;
  cpf: string;
  telefone: string;
  email?: string;
  criadoEm: string;
}

export interface Veiculo {
  id: string;
  placa: string;
  modelo?: string;
  cor?: string;
  tipo: TipoVeiculo;
  clienteId: string;
}

export interface Vaga {
  id: string;
  numero: string;
  /** Tipo de veículo que a vaga comporta. */
  tipo: TipoVeiculo;
  status: StatusVaga;
  observacoes?: string;
}

export interface RegistroEstacionamento {
  id: string;
  vagaId: string;
  veiculoId: string;
  entrada: string;
  saida?: string;
  status: StatusRegistro;
  valorCobrado?: number;
  usuarioEntradaId: string;
  usuarioSaidaId?: string;
}
