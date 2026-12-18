import {
  calcularPagoAte,
  fimDaCarencia,
  isento,
  situacaoContrato,
  somarMeses,
} from './cobertura';

const data = (iso: string) => new Date(iso);

describe('somarMeses', () => {
  it('mantém o dia e o horário (meia-noite em Brasília = 03:00 UTC)', () => {
    expect(somarMeses(data('2026-12-17T03:00:00Z'), 1).toISOString()).toBe(
      '2027-01-17T03:00:00.000Z',
    );
    expect(somarMeses(data('2026-12-17T03:00:00Z'), 12).toISOString()).toBe(
      '2027-12-17T03:00:00.000Z',
    );
  });

  it('dia 31 vira o último dia dos meses curtos', () => {
    expect(somarMeses(data('2027-01-31T03:00:00Z'), 1).toISOString()).toBe(
      '2027-02-28T03:00:00.000Z',
    );
    expect(somarMeses(data('2028-01-31T03:00:00Z'), 1).toISOString()).toBe(
      '2028-02-29T03:00:00.000Z',
    );
  });

  it('não escorrega: vencimentos sempre ancorados no início', () => {
    const inicio = data('2027-01-31T03:00:00Z');
    expect(calcularPagoAte(inicio, 2).toISOString()).toBe(
      '2027-03-31T03:00:00.000Z',
    );
    expect(calcularPagoAte(inicio, 0)).toEqual(inicio);
  });
});

describe('situacaoContrato', () => {
  const pagoAte = data('2027-01-17T03:00:00Z');
  const base = { pagoAte, carenciaDias: 5, encerradoEm: null };
  const em = (iso: string) => situacaoContrato(base, data(iso));

  it('antes do vencimento: em dia', () => {
    expect(em('2027-01-01T12:00:00Z')).toBe('em_dia');
    expect(em('2027-01-17T02:59:59Z')).toBe('em_dia');
  });

  it('do vencimento até o fim da carência: carência', () => {
    expect(em('2027-01-17T03:00:00Z')).toBe('carencia');
    expect(em('2027-01-22T02:59:59Z')).toBe('carencia');
  });

  it('depois da carência: atrasado', () => {
    expect(fimDaCarencia(pagoAte, 5).toISOString()).toBe(
      '2027-01-22T03:00:00.000Z',
    );
    expect(em('2027-01-22T03:00:00Z')).toBe('atrasado');
    expect(em('2027-06-01T00:00:00Z')).toBe('atrasado');
  });

  it('carência zero: vence e já está atrasado', () => {
    const semCarencia = { ...base, carenciaDias: 0 };
    expect(situacaoContrato(semCarencia, pagoAte)).toBe('atrasado');
  });

  it('encerrado vale mais que qualquer data', () => {
    const encerrado = { ...base, encerradoEm: data('2027-01-10T15:00:00Z') };
    expect(situacaoContrato(encerrado, data('2027-01-11T00:00:00Z'))).toBe(
      'encerrado',
    );
  });

  it('isento só em dia ou na carência', () => {
    expect(isento('em_dia')).toBe(true);
    expect(isento('carencia')).toBe(true);
    expect(isento('atrasado')).toBe(false);
    expect(isento('encerrado')).toBe(false);
  });
});
