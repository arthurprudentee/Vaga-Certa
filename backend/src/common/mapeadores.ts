// Conversões do formato do banco (Prisma) para o formato da API (src/domain):
// datas viram string ISO e campos nulos são omitidos.

import type { Cliente, Vaga, Veiculo, VeiculoDetalhado } from '../domain';
import type {
  Cliente as ClienteDb,
  Vaga as VagaDb,
  Veiculo as VeiculoDb,
} from '../generated/prisma/client';

export function vagaParaApi(v: VagaDb): Vaga {
  return {
    id: v.id,
    numero: v.numero,
    tipo: v.tipo,
    status: v.status,
    ...(v.observacoes !== null && { observacoes: v.observacoes }),
  };
}

export function clienteParaApi(c: ClienteDb): Cliente {
  return {
    id: c.id,
    nome: c.nome,
    cpf: c.cpf,
    telefone: c.telefone,
    ...(c.email !== null && { email: c.email }),
    criadoEm: c.criadoEm.toISOString(),
  };
}

export function veiculoParaApi(v: VeiculoDb): Veiculo {
  return {
    id: v.id,
    placa: v.placa,
    tipo: v.tipo,
    clienteId: v.clienteId,
    ...(v.modelo !== null && { modelo: v.modelo }),
    ...(v.cor !== null && { cor: v.cor }),
  };
}

/** Campos do dono incluídos junto com o veículo. */
export const CAMPOS_DONO = {
  id: true,
  nome: true,
  cpf: true,
  telefone: true,
} as const;

export function veiculoDetalhadoParaApi(
  v: VeiculoDb & { cliente: VeiculoDetalhado['cliente'] },
): VeiculoDetalhado {
  return { ...veiculoParaApi(v), cliente: v.cliente };
}
