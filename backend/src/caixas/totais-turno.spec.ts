import { calcularTotaisTurno } from './totais-turno';

describe('calcularTotaisTurno', () => {
  it('turno sem saídas: esperado na gaveta é só o fundo de troco', () => {
    const t = calcularTotaisTurno({ fundoTrocoCentavos: 5000, saidas: [] });
    expect(t).toEqual({
      saidas: 0,
      saidasSemCobranca: 0,
      mensalidades: { saidas: 0, total: 0 },
      recebido: 0,
      porForma: [
        { forma: 'dinheiro', saidas: 0, total: 0 },
        { forma: 'pix', saidas: 0, total: 0 },
        { forma: 'debito', saidas: 0, total: 0 },
        { forma: 'credito', saidas: 0, total: 0 },
      ],
      dinheiroEsperado: 50,
    });
    expect(t).not.toHaveProperty('diferenca');
  });

  it('soma por forma; só o dinheiro entra na gaveta', () => {
    const t = calcularTotaisTurno({
      fundoTrocoCentavos: 10000,
      saidas: [
        { centavos: 2000, forma: 'dinheiro' },
        { centavos: 1550, forma: 'dinheiro' },
        { centavos: 3000, forma: 'pix' },
        { centavos: 1000, forma: 'debito' },
        { centavos: 5100, forma: 'credito' },
        { centavos: 0, forma: null },
      ],
    });
    expect(t.saidas).toBe(6);
    expect(t.saidasSemCobranca).toBe(1);
    expect(t.recebido).toBe(126.5);
    expect(t.porForma).toEqual([
      { forma: 'dinheiro', saidas: 2, total: 35.5 },
      { forma: 'pix', saidas: 1, total: 30 },
      { forma: 'debito', saidas: 1, total: 10 },
      { forma: 'credito', saidas: 1, total: 51 },
    ]);
    // 100,00 de fundo + 35,50 recebidos em dinheiro
    expect(t.dinheiroEsperado).toBe(135.5);
  });

  it('mensalidades entram nas formas, no recebido e na gaveta, mas não nas saídas', () => {
    const t = calcularTotaisTurno({
      fundoTrocoCentavos: 5000,
      saidas: [
        { centavos: 1000, forma: 'dinheiro' },
        { centavos: 0, forma: null },
      ],
      mensalidades: [
        { centavos: 25000, forma: 'dinheiro' },
        { centavos: 30000, forma: 'pix' },
      ],
    });
    expect(t.saidas).toBe(2);
    expect(t.saidasSemCobranca).toBe(1);
    expect(t.mensalidades).toEqual({ saidas: 2, total: 550 });
    expect(t.recebido).toBe(560);
    expect(t.porForma[0]).toEqual({ forma: 'dinheiro', saidas: 2, total: 260 });
    expect(t.porForma[1]).toEqual({ forma: 'pix', saidas: 1, total: 300 });
    // 50 de fundo + 10 da saída + 250 da mensalidade
    expect(t.dinheiroEsperado).toBe(310);
  });

  it('fechado: diferença positiva é sobra, negativa é falta', () => {
    const saidas = [{ centavos: 2000, forma: 'dinheiro' as const }];
    const base = { fundoTrocoCentavos: 5000, saidas };
    expect(
      calcularTotaisTurno({ ...base, dinheiroContadoCentavos: 7000 }).diferenca,
    ).toBe(0);
    expect(
      calcularTotaisTurno({ ...base, dinheiroContadoCentavos: 7250 }).diferenca,
    ).toBe(2.5);
    expect(
      calcularTotaisTurno({ ...base, dinheiroContadoCentavos: 6990 }).diferenca,
    ).toBe(-0.1);
  });
});
