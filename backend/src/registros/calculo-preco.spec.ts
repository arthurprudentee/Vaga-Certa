import {
  calcularValor,
  paraCentavos,
  paraReais,
  PrecoEmCentavos,
} from './calculo-preco';

// Tabela do carro: 1ª hora R$ 10, adicional R$ 5, diária R$ 50, tolerância 15 min.
const CARRO: PrecoEmCentavos = {
  primeiraHora: 1000,
  horaAdicional: 500,
  diariaMaxima: 5000,
  toleranciaMinutos: 15,
};

const ENTRADA = new Date('2026-01-10T08:00:00.000Z');
const depois = (minutos: number, segundos = 0) =>
  new Date(ENTRADA.getTime() + minutos * 60_000 + segundos * 1000);
const valor = (minutos: number, segundos = 0) =>
  calcularValor(ENTRADA, depois(minutos, segundos), CARRO).centavos;

describe('calcularValor', () => {
  describe('tolerância', () => {
    it.each([0, 1, 10, 15])('%i min → grátis', (min) => {
      expect(valor(min)).toBe(0);
    });

    it('15 min e 1 s já passa da tolerância (arredonda para 16 min)', () => {
      expect(valor(15, 1)).toBe(1000);
    });
  });

  describe('primeira hora e horas adicionais', () => {
    it.each([
      [16, 1000], // passou da tolerância → 1ª hora
      [60, 1000], // exatamente 1h
      [61, 1500], // 1h01 → 1ª hora + 1 fração
      [120, 1500], // 2h
      [121, 2000], // 2h01
      [180, 2000], // 3h
    ])('%i min → %i centavos', (min, centavos) => {
      expect(valor(min)).toBe(centavos);
    });
  });

  describe('diária máxima', () => {
    it('9h atinge exatamente o teto (10 + 8×5 = 50)', () => {
      expect(valor(9 * 60)).toBe(5000);
    });

    it('10h fica limitado ao teto', () => {
      expect(valor(10 * 60)).toBe(5000);
    });

    it('24h exatas → 1 diária', () => {
      expect(valor(24 * 60)).toBe(5000);
    });
  });

  describe('mais de 24h: recomeça a cada dia, sem nova tolerância', () => {
    it.each([
      [24 * 60 + 5, 6000], // 1 diária + 1ª hora (sem tolerância no 2º dia)
      [24 * 60 + 61, 6500], // 1 diária + 2 horas
      [24 * 60 + 600, 10000], // 1 diária + teto do 2º dia
      [48 * 60, 10000], // 2 diárias
      [72 * 60 + 30, 16000], // 3 diárias + 1ª hora
    ])('%i min → %i centavos', (min, centavos) => {
      expect(valor(min)).toBe(centavos);
    });
  });

  it('devolve os minutos arredondados para cima', () => {
    expect(calcularValor(ENTRADA, depois(61, 1), CARRO).minutos).toBe(62);
  });

  it('saída antes da entrada (relógio errado) não cobra nem quebra', () => {
    expect(calcularValor(depois(10), ENTRADA, CARRO)).toEqual({
      minutos: 0,
      centavos: 0,
    });
  });

  it('respeita tolerância zero', () => {
    expect(
      calcularValor(ENTRADA, depois(1), { ...CARRO, toleranciaMinutos: 0 })
        .centavos,
    ).toBe(1000);
  });
});

describe('conversões', () => {
  it('paraCentavos lida com Decimal (string) e evita erro de ponto flutuante', () => {
    expect(paraCentavos({ toString: () => '10.50' })).toBe(1050);
    expect(paraCentavos(0.1 + 0.2)).toBe(30);
    expect(paraCentavos({ toString: () => '19.99' })).toBe(1999);
  });

  it('paraReais', () => {
    expect(paraReais(1050)).toBe(10.5);
  });
});
