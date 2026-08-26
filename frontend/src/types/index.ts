// Tipos centrais do domínio do Vaga Certa.
// Ajuste/expanda conforme o escopo real do sistema for definido.

export interface Vaga {
  id: string;
  numero: string;
  ocupada: boolean;
}

export interface Veiculo {
  id: string;
  placa: string;
  modelo?: string;
}

export interface RegistroEstacionamento {
  id: string;
  vagaId: string;
  veiculoId: string;
  entrada: string; // ISO date string
  saida?: string;  // ISO date string
}
