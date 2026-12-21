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
      PROXIES_CONFIAVEIS: 0,
    });
  });

  it('PROXIES_CONFIAVEIS vira número e recusa valor inválido', () => {
    expect(
      validateEnv({ ...base, PROXIES_CONFIAVEIS: '1' }).PROXIES_CONFIAVEIS,
    ).toBe(1);
    expect(() => validateEnv({ ...base, PROXIES_CONFIAVEIS: 'sim' })).toThrow(
      'PROXIES_CONFIAVEIS',
    );
  });

  it('separa várias origens de CORS', () => {
    const env = validateEnv({
      ...base,
      CORS_ORIGIN: 'http://a.com, http://b.com',
    });
    expect(env.CORS_ORIGIN).toEqual(['http://a.com', 'http://b.com']);
  });

  it('lê o primeiro administrador (email em minúsculas)', () => {
    const env = validateEnv({
      ...base,
      ADMIN_EMAIL: ' Admin@X.com ',
      ADMIN_SENHA: 'senha-forte-1',
    });
    expect(env).toMatchObject({
      ADMIN_EMAIL: 'admin@x.com',
      ADMIN_SENHA: 'senha-forte-1',
    });
  });

  it.each([
    ['sem DATABASE_URL', { ...base, DATABASE_URL: '' }, /DATABASE_URL/],
    ['sem JWT_SECRET', { DATABASE_URL: base.DATABASE_URL }, /JWT_SECRET/],
    ['JWT_SECRET curto', { ...base, JWT_SECRET: 'curto' }, /32 caracteres/],
    ['PORT inválida', { ...base, PORT: 'abc' }, /PORT/],
    ['só ADMIN_EMAIL', { ...base, ADMIN_EMAIL: 'a@a.com' }, /juntos/],
    [
      'ADMIN_SENHA curta',
      { ...base, ADMIN_EMAIL: 'a@a.com', ADMIN_SENHA: '123' },
      /8 caracteres/,
    ],
    [
      'JWT_EXPIRES_IN inválida',
      { ...base, JWT_EXPIRES_IN: '8 horas' },
      /JWT_EXPIRES_IN/,
    ],
  ])('rejeita: %s', (_, config, erro) => {
    expect(() => validateEnv(config)).toThrow(erro);
  });
});
