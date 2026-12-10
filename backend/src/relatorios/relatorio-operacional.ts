// Relatório operacional: movimento (entradas/saídas por dia e hora), permanência,
// ocupação das vagas, pico de veículos simultâneos e produção por operador.
// Função pura (sem banco), para ser testada isoladamente.

import type {
  RelatorioOperacional,
  StatusRegistro,
  TipoVeiculo,
} from '../domain';
import {
  diasDoPeriodo,
  FAIXAS,
  faixaDaPermanencia,
  fracao,
  minutosEntre,
  noFuso,
  TIPOS,
} from './periodo';

/** Registro que toca o período (entrou antes do fim e não saiu antes do início). */
export interface RegistroParaOperacional {
  vagaId: string;
  tipo: TipoVeiculo;
  status: StatusRegistro;
  entrada: Date;
  saida: Date | null;
  /** Valor cobrado em centavos (null enquanto em aberto ou se cancelado). */
  centavos: number | null;
  usuarioEntradaId: string;
  usuarioSaidaId: string | null;
}

export interface DadosOperacional {
  de: Date;
  ate: Date;
  agora: Date;
  fuso: string;
  registros: RegistroParaOperacional[];
  vagas: { id: string; numero: string; tipo: TipoVeiculo }[];
  /** id → nome de todos os usuários. */
  usuarios: Map<string, string>;
}

interface Contagem {
  entradas: number;
  saidas: number;
}

const media = (soma: number, n: number) => (n ? Math.round(soma / n) : 0);

export function montarRelatorioOperacional(
  d: DadosOperacional,
): RelatorioOperacional {
  const noPeriodo = (data: Date | null): data is Date =>
    !!data && data >= d.de && data <= d.ate;
  // Ocupação só é medida até agora (o futuro do período ainda não aconteceu).
  const fimMedido = Math.min(d.ate.getTime(), d.agora.getTime());
  const msDisponiveis = Math.max(0, fimMedido - d.de.getTime());

  const porDia = new Map<string, Contagem>(
    diasDoPeriodo(d.de, d.ate, d.fuso).map((dia) => [
      dia,
      { entradas: 0, saidas: 0 },
    ]),
  );
  const porHora: Contagem[] = Array.from({ length: 24 }, () => ({
    entradas: 0,
    saidas: 0,
  }));
  const porTipo = new Map(
    TIPOS.map((t) => [
      t,
      { entradas: 0, saidas: 0, minutos: 0, msOcupado: 0, vagas: 0 },
    ]),
  );
  const porFaixa = new Map(FAIXAS.map((f) => [f, 0]));
  const porVaga = new Map(
    d.vagas.map((v) => [v.id, { ...v, usos: 0, msOcupado: 0 }]),
  );
  for (const v of d.vagas) porTipo.get(v.tipo)!.vagas++;

  const operadores = new Map<
    string,
    { entradas: number; saidas: number; cancelamentos: number }
  >();
  const operador = (id: string) => {
    let o = operadores.get(id);
    if (!o) {
      o = { entradas: 0, saidas: 0, cancelamentos: 0 };
      operadores.set(id, o);
    }
    return o;
  };

  let entradas = 0;
  let saidas = 0;
  let cancelamentos = 0;
  let minutosSaidas = 0;
  let msOcupadoTotal = 0;
  /** Para o pico: +1 quando o veículo passa a contar no período, -1 quando deixa. */
  const eventos: { t: number; delta: number }[] = [];

  for (const r of d.registros) {
    if (r.status === 'cancelado') {
      if (noPeriodo(r.saida)) {
        cancelamentos++;
        if (r.usuarioSaidaId) operador(r.usuarioSaidaId).cancelamentos++;
      }
      continue; // Entrada lançada por engano: não conta como movimento nem ocupação.
    }

    const tipo = porTipo.get(r.tipo)!;
    if (noPeriodo(r.entrada)) {
      entradas++;
      tipo.entradas++;
      const { dia, hora } = noFuso(r.entrada, d.fuso);
      porDia.get(dia)!.entradas++;
      porHora[hora].entradas++;
      operador(r.usuarioEntradaId).entradas++;
      const vaga = porVaga.get(r.vagaId);
      if (vaga) vaga.usos++;
    }

    if (r.status === 'finalizado' && noPeriodo(r.saida)) {
      const minutos = minutosEntre(r.entrada, r.saida);
      saidas++;
      minutosSaidas += minutos;
      tipo.saidas++;
      tipo.minutos += minutos;
      const { dia, hora } = noFuso(r.saida, d.fuso);
      porDia.get(dia)!.saidas++;
      porHora[hora].saidas++;
      const faixa = faixaDaPermanencia(minutos, r.centavos ?? 0);
      porFaixa.set(faixa, porFaixa.get(faixa)! + 1);
      if (r.usuarioSaidaId) operador(r.usuarioSaidaId).saidas++;
    }

    // Parte da permanência que caiu dentro do período (até agora).
    const inicio = Math.max(r.entrada.getTime(), d.de.getTime());
    const fim = Math.min((r.saida ?? d.agora).getTime(), fimMedido);
    if (fim > inicio) {
      const ms = fim - inicio;
      msOcupadoTotal += ms;
      tipo.msOcupado += ms;
      const vaga = porVaga.get(r.vagaId);
      if (vaga) vaga.msOcupado += ms;
      eventos.push({ t: inicio, delta: 1 }, { t: fim, delta: -1 });
    }
  }

  // Pico: percorre os eventos em ordem; quem sai num instante sai antes de quem entra.
  eventos.sort((a, b) => a.t - b.t || a.delta - b.delta);
  let atual = 0;
  const pico = { veiculos: 0, em: null as string | null };
  for (const e of eventos) {
    atual += e.delta;
    if (atual > pico.veiculos) {
      pico.veiculos = atual;
      pico.em = new Date(e.t).toISOString();
    }
  }

  const ocupacao = (msOcupado: number, vagas: number) =>
    Math.min(1, fracao(msOcupado, vagas * msDisponiveis));

  return {
    de: d.de.toISOString(),
    ate: d.ate.toISOString(),
    fuso: d.fuso,
    entradas,
    saidas,
    cancelamentos,
    permanenciaMediaMinutos: media(minutosSaidas, saidas),
    ocupacaoMedia: ocupacao(msOcupadoTotal, d.vagas.length),
    pico,
    porDia: [...porDia.entries()].map(([dia, c]) => ({ dia, ...c })),
    porHora: porHora.map((c, hora) => ({ hora, ...c })),
    porTipo: TIPOS.map((t) => {
      const c = porTipo.get(t)!;
      return {
        tipo: t,
        entradas: c.entradas,
        saidas: c.saidas,
        permanenciaMediaMinutos: media(c.minutos, c.saidas),
        ocupacaoMedia: ocupacao(c.msOcupado, c.vagas),
      };
    }),
    porFaixa: FAIXAS.map((faixa) => ({ faixa, saidas: porFaixa.get(faixa)! })),
    vagas: [...porVaga.values()]
      .sort((a, b) =>
        a.numero.localeCompare(b.numero, 'pt-BR', { numeric: true }),
      )
      .map((v) => ({
        vagaId: v.id,
        numero: v.numero,
        tipo: v.tipo,
        usos: v.usos,
        minutosOcupada: Math.round(v.msOcupado / 60_000),
        ocupacao: ocupacao(v.msOcupado, 1),
      })),
    operadores: [...operadores.entries()]
      .map(([usuarioId, o]) => ({
        usuarioId,
        nome: d.usuarios.get(usuarioId) ?? 'Desconhecido',
        ...o,
      }))
      .sort(
        (a, b) =>
          b.entradas + b.saidas - (a.entradas + a.saidas) ||
          a.nome.localeCompare(b.nome),
      ),
  };
}
