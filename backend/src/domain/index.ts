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

// ---------- Respostas compostas da API ----------

/** Resposta de listagens paginadas. */
export interface Pagina<T> {
  itens: T[];
  total: number;
  pagina: number;
  porPagina: number;
}

/** GET /clientes/:id — cliente com seus veículos. */
export interface ClienteDetalhado extends Cliente {
  veiculos: Veiculo[];
}

/** GET /veiculos/:id e /veiculos/placa/:placa — veículo com o dono. */
export interface VeiculoDetalhado extends Veiculo {
  cliente: Pick<Cliente, 'id' | 'nome' | 'cpf' | 'telefone'>;
}

/** GET /vagas/resumo — contagem de vagas por status. */
export interface ResumoVagas {
  total: number;
  livre: number;
  ocupada: number;
  manutencao: number;
}

// ---------- Cobrança e registros ----------

/** Preço por tipo de veículo (valores em reais). */
export interface TabelaPreco {
  tipo: TipoVeiculo;
  primeiraHora: number;
  horaAdicional: number;
  diariaMaxima: number;
  toleranciaMinutos: number;
}

/** Registro com os dados necessários para exibir em tela. */
export interface RegistroDetalhado extends RegistroEstacionamento {
  vaga: Pick<Vaga, 'id' | 'numero'>;
  veiculo: Pick<Veiculo, 'id' | 'placa' | 'tipo' | 'modelo'>;
  cliente: Pick<Cliente, 'id' | 'nome'>;
}

/** GET /registros/:id/valor — quanto custaria sair agora. */
export interface PreviaSaida {
  registroId: string;
  entrada: string;
  saida: string;
  minutos: number;
  valor: number;
}
