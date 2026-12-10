// Partes do relatório informativo que não são simples contagens do banco:
// clientes mais frequentes no período. Função pura; somas em CENTAVOS.

import type { RelatorioInformativo } from '../domain';
import { paraReais } from '../registros/calculo-preco';

export interface VisitaParaInformativo {
  clienteId: string;
  nome: string;
  entrada: Date;
  /** Valor pago (null enquanto o veículo ainda está estacionado). */
  centavos: number | null;
}

export const CLIENTES_FREQUENTES = 10;

export function clientesFrequentes(visitas: VisitaParaInformativo[]): {
  comMovimento: number;
  frequentes: RelatorioInformativo['clientesFrequentes'];
} {
  const porCliente = new Map<
    string,
    { nome: string; visitas: number; centavos: number; ultima: Date }
  >();
  for (const v of visitas) {
    const c = porCliente.get(v.clienteId);
    if (!c) {
      porCliente.set(v.clienteId, {
        nome: v.nome,
        visitas: 1,
        centavos: v.centavos ?? 0,
        ultima: v.entrada,
      });
      continue;
    }
    c.visitas++;
    c.centavos += v.centavos ?? 0;
    if (v.entrada > c.ultima) c.ultima = v.entrada;
  }

  const frequentes = [...porCliente.entries()]
    .sort(
      ([, a], [, b]) =>
        b.visitas - a.visitas ||
        b.centavos - a.centavos ||
        a.nome.localeCompare(b.nome),
    )
    .slice(0, CLIENTES_FREQUENTES)
    .map(([clienteId, c]) => ({
      clienteId,
      nome: c.nome,
      visitas: c.visitas,
      totalPago: paraReais(c.centavos),
      ultimaVisita: c.ultima.toISOString(),
    }));

  return { comMovimento: porCliente.size, frequentes };
}
