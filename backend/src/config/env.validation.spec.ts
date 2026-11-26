import { validateEnv } from './env.validation';

const base = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  JWT_SECRET: 'x'.repeat(32),
};

describe('validateEnv', () => {
  it('aplica os valores padrão', () => {
    expect(validateEnv(base)).toEqual({
      ...base,
      PORT: 3000,
      JWT_EXPIRES_IN: '8h',
      CORS_ORIGIN: ['http://localhost:5173'],
    });
  });

  it('separa várias origens de CORS', () => {
    const env = validateEnv({
      ...base,
      CORS_ORIGIN: 'http://a.com, http://b.com',
    });
    expect(env.CORS_ORIGIN).toEqual(['http://a.com', 'http://b.com']);
  });

  it.each([
    ['sem DATABASE_URL', { ...base, DATABASE_URL: '' }, /DATABASE_URL/],
    ['sem JWT_SECRET', { DATABASE_URL: base.DATABASE_URL }, /JWT_SECRET/],
    ['JWT_SECRET curto', { ...base, JWT_SECRET: 'curto' }, /32 caracteres/],
    ['PORT inválida', { ...base, PORT: 'abc' }, /PORT/],
    [
      'JWT_EXPIRES_IN inválida',
      { ...base, JWT_EXPIRES_IN: '8 horas' },
      /JWT_EXPIRES_IN/,
    ],
  ])('rejeita: %s', (_, config, erro) => {
    expect(() => validateEnv(config)).toThrow(erro);
  });
});
