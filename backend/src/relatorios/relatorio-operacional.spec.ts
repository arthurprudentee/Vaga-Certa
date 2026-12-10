import {
  montarRelatorioOperacional,
  type DadosOperacional,
  type RegistroParaOperacional,
} from './relatorio-operacional';

// Período: 09/12/2026 inteiro em São Paulo (03:00Z do dia 9 até 02:59:59.999Z do dia 10).
const de = new Date('2026-12-09T03:00:00.000Z');
const ate = new Date('2026-12-10T02:59:59.999Z');
const h = (hora: number, min = 0) =>
  new Date(Date.UTC(2026, 11, 9, hora + 3, min)); // hora local de SP

const base: DadosOperacional = {
  de,
  ate,
  agora: new Date('2026-12-11T00:00:00Z'), // período já terminou
  fuso: 'America/Sao_Paulo',
  registros: [],
  vagas: [
    { id: 'v1', numero: 'A1', tipo: 'carro' },
    { id: 'v2', numero: 'A2', tipo: 'carro' },
    { id: 'v10', numero: 'A10', tipo: 'carro' },
    { id: 'm1', numero: 'M1', tipo: 'moto' },
  ],
  usuarios: new Map([
    ['ana', 'Ana'],
    ['bruno', 'Bruno'],
  ]),
};

const registro = (
  r: Partial<RegistroParaOperacional>,
): RegistroParaOperacional => ({
  vagaId: 'v1',
  tipo: 'carro',
  status: 'finalizado',
  entrada: h(8),
  saida: h(10),
  centavos: 1500,
  usuarioEntradaId: 'ana',
  usuarioSaidaId: 'bruno',
  ...r,
});

describe('montarRelatorioOperacional', () => {
  it('sem movimento: zerado, 24 horas, 1 dia, vagas em ordem numérica', () => {
    const r = montarRelatorioOperacional(base);
    expect(r).toMatchObject({
      entradas: 0,
      saidas: 0,
      cancelamentos: 0,
      permanenciaMediaMinutos: 0,
      ocupacaoMedia: 0,
      pico: { veiculos: 0, em: null },
      porDia: [{ dia: '2026-12-09', entradas: 0, saidas: 0 }],
      operadores: [],
    });
    expect(r.porHora).toHaveLength(24);
    expect(r.vagas.map((v) => v.numero)).toEqual(['A1', 'A2', 'A10', 'M1']);
  });

  it('conta entradas, saídas, horas, faixas, operadores e ocupação', () => {
    const r = montarRelatorioOperacional({
      ...base,
      registros: [
        registro({}), // 08h–10h na A1
        registro({ vagaId: 'v2', entrada: h(9), saida: h(9, 10), centavos: 0 }), // tolerância
        // Entrou ontem às 20h, saiu hoje às 02h: só a saída e 2h de ocupação contam.
        registro({
          vagaId: 'v10',
          entrada: new Date('2026-12-08T23:00:00Z'),
          saida: h(2),
          centavos: 3500,
        }),
        // Cancelada: só conta como cancelamento.
        registro({
          vagaId: 'm1',
          tipo: 'moto',
          status: 'cancelado',
          entrada: h(9),
          saida: h(9, 5),
          centavos: null,
          usuarioSaidaId: 'ana',
        }),
      ],
    });

    expect(r.entradas).toBe(2);
    expect(r.saidas).toBe(3);
    expect(r.cancelamentos).toBe(1);
    expect(r.porHora[8].entradas).toBe(1);
    expect(r.porHora[9]).toEqual({ hora: 9, entradas: 1, saidas: 1 });
    expect(r.porHora[2].saidas).toBe(1);
    // (120 + 10 + 360) / 3
    expect(r.permanenciaMediaMinutos).toBe(163);
    expect(r.porFaixa.find((f) => f.faixa === 'ate_tolerancia')!.saidas).toBe(
      1,
    );
    expect(r.porFaixa.find((f) => f.faixa === '1h_3h')!.saidas).toBe(1);
    expect(r.porFaixa.find((f) => f.faixa === '3h_6h')!.saidas).toBe(1);
    // Ocupado: 2h + 10min + 2h = 250min de 4 vagas × 1440min
    expect(r.ocupacaoMedia).toBeCloseTo(250 / (4 * 1440), 4);
    expect(r.porTipo[0]).toMatchObject({
      tipo: 'carro',
      entradas: 2,
      saidas: 3,
    });
    expect(r.porTipo[0].ocupacaoMedia).toBeCloseTo(250 / (3 * 1440), 4);
    expect(r.porTipo[1]).toMatchObject({ tipo: 'moto', ocupacaoMedia: 0 });
    expect(r.vagas.find((v) => v.numero === 'A1')).toMatchObject({
      usos: 1,
      minutosOcupada: 120,
    });
    expect(r.vagas.find((v) => v.numero === 'A10')).toMatchObject({
      usos: 0,
      minutosOcupada: 120,
    });
    expect(r.operadores).toEqual([
      {
        usuarioId: 'bruno',
        nome: 'Bruno',
        entradas: 0,
        saidas: 3,
        cancelamentos: 0,
      },
      {
        usuarioId: 'ana',
        nome: 'Ana',
        entradas: 2,
        saidas: 0,
        cancelamentos: 1,
      },
    ]);
    // A1 (08–10) e A2 (09:00–09:10) ao mesmo tempo.
    expect(r.pico).toEqual({ veiculos: 2, em: h(9).toISOString() });
  });

  it('em aberto ocupa até agora; período em andamento mede só até agora', () => {
    const r = montarRelatorioOperacional({
      ...base,
      agora: h(12),
      registros: [
        registro({
          status: 'em_aberto',
          entrada: h(6),
          saida: null,
          centavos: null,
        }),
      ],
    });
    expect(r.entradas).toBe(1);
    expect(r.saidas).toBe(0);
    // 6h ocupadas de 12h decorridas, numa das 4 vagas.
    expect(r.ocupacaoMedia).toBeCloseTo(6 / (4 * 12), 4);
    expect(r.vagas[0].ocupacao).toBe(0.5);
  });

  it('saída e entrada no mesmo instante não somam no pico', () => {
    const r = montarRelatorioOperacional({
      ...base,
      registros: [
        registro({ entrada: h(8), saida: h(10) }),
        registro({ vagaId: 'v2', entrada: h(10), saida: h(11) }),
      ],
    });
    expect(r.pico.veiculos).toBe(1);
  });
});
