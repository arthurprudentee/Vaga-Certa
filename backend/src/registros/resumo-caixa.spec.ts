import type { TipoVeiculo } from '../domain';
import type { PrecoEmCentavos } from './calculo-preco';
import { montarResumoCaixa, type DadosCaixa } from './resumo-caixa';

const CARRO: PrecoEmCentavos = {
  primeiraHora: 1000,
  horaAdicional: 500,
  diariaMaxima: 5000,
  toleranciaMinutos: 15,
};
const MOTO: PrecoEmCentavos = {
  primeiraHora: 600,
  horaAdicional: 300,
  diariaMaxima: 3000,
  toleranciaMinutos: 15,
};
const precos = new Map<TipoVeiculo, PrecoEmCentavos>([
  ['carro', CARRO],
  ['moto', MOTO],
]);

const agora = new Date('2026-12-03T18:00:00Z');
const minutosAtras = (m: number) => new Date(agora.getTime() - m * 60_000);
const ana = { id: 'u1', nome: 'Ana' };
const bruno = { id: 'u2', nome: 'Bruno' };

const base: DadosCaixa = {
  de: new Date('2026-12-03T03:00:00Z'),
  ate: new Date('2026-12-04T02:59:59.999Z'),
  agora,
  saidas: [],
  cancelamentos: 0,
  abertos: [],
  precos,
};

describe('montarResumoCaixa', () => {
  it('período sem movimento: tudo zerado, com os 4 tipos listados', () => {
    const r = montarResumoCaixa(base);
    expect(r).toMatchObject({
      totalRecebido: 0,
      saidas: 0,
      saidasSemCobranca: 0,
      ticketMedio: 0,
      cancelamentos: 0,
      porOperador: [],
      emAberto: { veiculos: 0, valorEstimado: 0 },
    });
    expect(r.porTipo.map((t) => t.tipo)).toEqual([
      'carro',
      'moto',
      'van',
      'caminhao',
    ]);
  });

  it('soma por tipo e por operador; tolerância conta como saída sem cobrança', () => {
    const r = montarResumoCaixa({
      ...base,
      cancelamentos: 1,
      saidas: [
        { centavos: 2000, tipo: 'carro', operador: ana, forma: 'pix' },
        { centavos: 1050, tipo: 'carro', operador: bruno, forma: 'dinheiro' },
        { centavos: 0, tipo: 'moto', operador: ana, forma: null },
        { centavos: 5100, tipo: 'moto', operador: bruno, forma: 'dinheiro' },
      ],
    });
    expect(r.totalRecebido).toBe(81.5);
    expect(r.saidas).toBe(4);
    expect(r.saidasSemCobranca).toBe(1);
    expect(r.cancelamentos).toBe(1);
    // 81,50 / 3 saídas cobradas = 27,1666… → 27,17
    expect(r.ticketMedio).toBe(27.17);
    expect(r.porTipo).toEqual([
      { tipo: 'carro', saidas: 2, total: 30.5 },
      { tipo: 'moto', saidas: 2, total: 51 },
      { tipo: 'van', saidas: 0, total: 0 },
      { tipo: 'caminhao', saidas: 0, total: 0 },
    ]);
    // Maior valor primeiro.
    expect(r.porOperador).toEqual([
      { usuarioId: 'u2', nome: 'Bruno', saidas: 2, total: 61.5 },
      { usuarioId: 'u1', nome: 'Ana', saidas: 2, total: 20 },
    ]);
    // Saída sem cobrança não entra em nenhuma forma.
    expect(r.porForma).toEqual([
      { forma: 'dinheiro', saidas: 2, total: 61.5 },
      { forma: 'pix', saidas: 1, total: 20 },
      { forma: 'debito', saidas: 0, total: 0 },
      { forma: 'credito', saidas: 0, total: 0 },
    ]);
  });

  it('estima o valor dos estacionados com a regra de cobrança', () => {
    const r = montarResumoCaixa({
      ...base,
      abertos: [
        { entrada: minutosAtras(150), tipo: 'carro' }, // R$ 20
        { entrada: minutosAtras(10), tipo: 'moto' }, // tolerância
        { entrada: minutosAtras(30 * 60), tipo: 'moto' }, // R$ 51
      ],
    });
    expect(r.emAberto).toEqual({
      veiculos: 3,
      valorEstimado: 71,
      calculadoEm: agora.toISOString(),
    });
  });

  it('mensalista estacionado conta como veículo, mas não na estimativa', () => {
    const r = montarResumoCaixa({
      ...base,
      abertos: [
        { entrada: minutosAtras(150), tipo: 'carro' }, // R$ 20
        { entrada: minutosAtras(150), tipo: 'carro', mensalista: true },
      ],
    });
    expect(r.emAberto).toMatchObject({ veiculos: 2, valorEstimado: 20 });
  });

  it('mensalidades entram no total, nas formas e no operador, mas não no ticket médio', () => {
    const r = montarResumoCaixa({
      ...base,
      saidas: [
        { centavos: 2000, tipo: 'carro', operador: ana, forma: 'pix' },
        { centavos: 1000, tipo: 'carro', operador: ana, forma: 'dinheiro' },
      ],
      mensalidades: [
        { centavos: 30000, operador: bruno, forma: 'pix' },
        { centavos: 25000, operador: ana, forma: 'dinheiro' },
      ],
    });
    expect(r.totalRecebido).toBe(580);
    expect(r.mensalidades).toEqual({ saidas: 2, total: 550 });
    expect(r.saidas).toBe(2);
    expect(r.ticketMedio).toBe(15);
    expect(r.porTipo[0]).toEqual({ tipo: 'carro', saidas: 2, total: 30 });
    expect(r.porForma.slice(0, 2)).toEqual([
      { forma: 'dinheiro', saidas: 2, total: 260 },
      { forma: 'pix', saidas: 2, total: 320 },
    ]);
    expect(r.porOperador).toEqual([
      { usuarioId: 'u2', nome: 'Bruno', saidas: 1, total: 300 },
      { usuarioId: 'u1', nome: 'Ana', saidas: 3, total: 280 },
    ]);
  });
});
