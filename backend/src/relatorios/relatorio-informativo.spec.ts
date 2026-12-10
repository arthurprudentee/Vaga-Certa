import { clientesFrequentes } from './relatorio-informativo';

const dia = (d: number) => new Date(Date.UTC(2026, 11, d, 12));

describe('clientesFrequentes', () => {
  it('sem visitas: lista vazia', () => {
    expect(clientesFrequentes([])).toEqual({ comMovimento: 0, frequentes: [] });
  });

  it('ordena por visitas e valor pago; em aberto não soma valor', () => {
    const r = clientesFrequentes([
      { clienteId: 'a', nome: 'Ana', entrada: dia(1), centavos: 1000 },
      { clienteId: 'b', nome: 'Bia', entrada: dia(2), centavos: 2000 },
      { clienteId: 'a', nome: 'Ana', entrada: dia(5), centavos: null },
      { clienteId: 'c', nome: 'Caio', entrada: dia(3), centavos: 5000 },
    ]);
    expect(r.comMovimento).toBe(3);
    expect(r.frequentes).toEqual([
      {
        clienteId: 'a',
        nome: 'Ana',
        visitas: 2,
        totalPago: 10,
        ultimaVisita: dia(5).toISOString(),
      },
      expect.objectContaining({ nome: 'Caio', visitas: 1, totalPago: 50 }),
      expect.objectContaining({ nome: 'Bia', visitas: 1, totalPago: 20 }),
    ]);
  });

  it('limita a 10 clientes', () => {
    const visitas = Array.from({ length: 15 }, (_, i) => ({
      clienteId: `c${i}`,
      nome: `Cliente ${i}`,
      entrada: dia(1),
      centavos: 1000,
    }));
    const r = clientesFrequentes(visitas);
    expect(r.comMovimento).toBe(15);
    expect(r.frequentes).toHaveLength(10);
  });
});
