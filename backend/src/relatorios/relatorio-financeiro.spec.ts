import type { TipoVeiculo } from '../domain';
import type { PrecoEmCentavos } from '../registros/calculo-preco';
import {
  montarRelatorioFinanceiro,
  type DadosFinanceiro,
  type SaidaParaFinanceiro,
} from './relatorio-financeiro';

const CARRO: PrecoEmCentavos = {
  primeiraHora: 1000,
  horaAdicional: 500,
  diariaMaxima: 5000,
  toleranciaMinutos: 15,
};

// Período: 08 e 09/12/2026 em São Paulo.
const de = new Date('2026-12-08T03:00:00.000Z');
const ate = new Date('2026-12-10T02:59:59.999Z');
const agora = new Date('2026-12-11T00:00:00Z');
const ana = { id: 'ana', nome: 'Ana' };
const bruno = { id: 'bruno', nome: 'Bruno' };

const base: DadosFinanceiro = {
  de,
  ate,
  agora,
  fuso: 'America/Sao_Paulo',
  saidas: [],
  anterior: {
    de: new Date('2026-12-06T03:00:00.000Z'),
    ate: new Date('2026-12-08T02:59:59.999Z'),
    centavos: 0,
    saidas: 0,
  },
  abertos: [],
  precos: new Map<TipoVeiculo, PrecoEmCentavos>([['carro', CARRO]]),
};

let seq = 0;
const saida = (
  s: Partial<SaidaParaFinanceiro> & { saida: Date },
): SaidaParaFinanceiro => ({
  registroId: `r${++seq}`,
  placa: 'ABC1D23',
  cliente: 'Cliente',
  tipo: 'carro',
  entrada: new Date(s.saida.getTime() - 90 * 60_000),
  centavos: 1500,
  operador: ana,
  ...s,
});

describe('montarRelatorioFinanceiro', () => {
  it('período sem movimento: zerado, um item por dia, variação nula', () => {
    const r = montarRelatorioFinanceiro(base);
    expect(r).toMatchObject({
      receita: 0,
      saidas: 0,
      ticketMedio: 0,
      mediaDiaria: 0,
      periodoAnterior: { receita: 0, variacao: null },
      porOperador: [],
      maioresCobrancas: [],
      aReceber: { veiculos: 0, valorEstimado: 0 },
    });
    expect(r.porDia.map((d) => d.dia)).toEqual(['2026-12-08', '2026-12-09']);
    expect(r.porTipo.every((t) => t.participacao === 0)).toBe(true);
    expect(r.mensalidades).toEqual({ pagamentos: 0, receita: 0 });
  });

  it('mensalidades ficam à parte da receita das saídas', () => {
    const r = montarRelatorioFinanceiro({
      ...base,
      saidas: [saida({ saida: new Date('2026-12-08T15:00:00Z') })],
      mensalidades: { pagamentos: 2, centavos: 55000 },
    });
    expect(r.receita).toBe(15);
    expect(r.mediaDiaria).toBe(7.5);
    expect(r.mensalidades).toEqual({ pagamentos: 2, receita: 550 });
  });

  it('soma receita por dia, tipo, faixa e operador; compara com o anterior', () => {
    const r = montarRelatorioFinanceiro({
      ...base,
      saidas: [
        saida({ saida: new Date('2026-12-08T15:00:00Z'), centavos: 1500 }),
        saida({
          saida: new Date('2026-12-08T16:00:00Z'),
          centavos: 0,
          operador: bruno,
        }),
        // 23h30 do dia 9 em SP (já dia 10 em UTC): conta no dia 9.
        saida({
          saida: new Date('2026-12-10T02:30:00Z'),
          centavos: 4500,
          tipo: 'moto',
          operador: bruno,
          placa: 'MOT0A12',
        }),
      ],
      anterior: { ...base.anterior, centavos: 4000, saidas: 2 },
    });

    expect(r.receita).toBe(60);
    expect(r.saidas).toBe(3);
    expect(r.saidasSemCobranca).toBe(1);
    expect(r.ticketMedio).toBe(30);
    expect(r.mediaDiaria).toBe(30);
    expect(r.periodoAnterior).toMatchObject({
      receita: 40,
      saidas: 2,
      variacao: 0.5,
    });
    expect(r.porDia).toEqual([
      { dia: '2026-12-08', saidas: 2, receita: 15 },
      { dia: '2026-12-09', saidas: 1, receita: 45 },
    ]);
    expect(r.porTipo[0]).toMatchObject({
      tipo: 'carro',
      saidas: 2,
      receita: 15,
      ticketMedio: 15,
      participacao: 0.25,
    });
    expect(r.porTipo[1]).toMatchObject({ tipo: 'moto', participacao: 0.75 });
    expect(r.porFaixa.find((f) => f.faixa === 'ate_tolerancia')).toMatchObject({
      saidas: 1,
      receita: 0,
    });
    expect(r.porFaixa.find((f) => f.faixa === '1h_3h')).toMatchObject({
      saidas: 2,
      receita: 60,
    });
    expect(r.porOperador.map((o) => [o.nome, o.receita])).toEqual([
      ['Bruno', 45],
      ['Ana', 15],
    ]);
    // Sem as saídas sem cobrança, da maior para a menor.
    expect(r.maioresCobrancas.map((c) => c.valor)).toEqual([45, 15]);
    expect(r.maioresCobrancas[0].placa).toBe('MOT0A12');
  });

  it('estima quanto os estacionados agora vão pagar', () => {
    const r = montarRelatorioFinanceiro({
      ...base,
      abertos: [
        { entrada: new Date(agora.getTime() - 2 * 3_600_000), tipo: 'carro' },
      ],
    });
    expect(r.aReceber).toMatchObject({ veiculos: 1, valorEstimado: 15 });
  });
});
