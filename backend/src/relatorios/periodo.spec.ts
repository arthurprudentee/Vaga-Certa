import { BadRequestException } from '@nestjs/common';
import {
  diasDoPeriodo,
  faixaDaPermanencia,
  fracao,
  fusoValido,
  noFuso,
  periodoAnterior,
  validarPeriodo,
} from './periodo';

const SP = 'America/Sao_Paulo';

describe('periodo dos relatórios', () => {
  it('valida a ordem e o tamanho máximo do período', () => {
    const de = new Date('2026-01-01T03:00:00Z');
    expect(() =>
      validarPeriodo(de, new Date('2026-12-31T03:00:00Z')),
    ).not.toThrow();
    expect(() => validarPeriodo(de, new Date('2025-12-31T03:00:00Z'))).toThrow(
      BadRequestException,
    );
    expect(() => validarPeriodo(de, new Date('2027-01-03T03:00:00Z'))).toThrow(
      /366 dias/,
    );
  });

  it('período anterior tem a mesma duração e termina 1 ms antes', () => {
    const p = periodoAnterior(
      new Date('2026-12-09T03:00:00.000Z'),
      new Date('2026-12-10T02:59:59.999Z'),
    );
    expect(p.de.toISOString()).toBe('2026-12-08T03:00:00.000Z');
    expect(p.ate.toISOString()).toBe('2026-12-09T02:59:59.999Z');
  });

  it('dia e hora no fuso de São Paulo (UTC-3)', () => {
    expect(noFuso(new Date('2026-12-10T02:30:00Z'), SP)).toEqual({
      dia: '2026-12-09',
      hora: 23,
    });
    expect(noFuso(new Date('2026-12-10T03:00:00Z'), SP)).toEqual({
      dia: '2026-12-10',
      hora: 0,
    });
  });

  it('lista todos os dias do período no fuso', () => {
    expect(
      diasDoPeriodo(
        new Date('2026-12-07T03:00:00Z'),
        new Date('2026-12-10T02:59:59.999Z'),
        SP,
      ),
    ).toEqual(['2026-12-07', '2026-12-08', '2026-12-09']);
  });

  it('reconhece fusos válidos', () => {
    expect(fusoValido(SP)).toBe(true);
    expect(fusoValido('Lugar/Inexistente')).toBe(false);
  });

  it('classifica a permanência em faixas; sem cobrança = tolerância', () => {
    expect(faixaDaPermanencia(10, 0)).toBe('ate_tolerancia');
    expect(faixaDaPermanencia(60, 1000)).toBe('ate_1h');
    expect(faixaDaPermanencia(61, 1500)).toBe('1h_3h');
    expect(faixaDaPermanencia(360, 3000)).toBe('3h_6h');
    expect(faixaDaPermanencia(1440, 5000)).toBe('12h_24h');
    expect(faixaDaPermanencia(1441, 6000)).toBe('mais_24h');
  });

  it('fração com 4 casas e zero quando o total é zero', () => {
    expect(fracao(1, 3)).toBe(0.3333);
    expect(fracao(5, 0)).toBe(0);
  });
});
