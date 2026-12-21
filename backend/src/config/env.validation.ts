export interface Env {
  DATABASE_URL: string;
  PORT: number;
  JWT_SECRET: string;
  /** Validade do token, ex.: "8h", "30m", "1d". */
  JWT_EXPIRES_IN: string;
  /** Origens liberadas no CORS, separadas por vírgula. */
  CORS_ORIGIN: string[];
  /** Quantos proxies existem na frente da API (0 = acesso direto). */
  PROXIES_CONFIAVEIS: number;
  /** Primeiro administrador, criado só se o banco não tiver nenhum usuário. */
  ADMIN_EMAIL?: string;
  ADMIN_SENHA?: string;
}

function obrigatoria(config: Record<string, unknown>, nome: string): string {
  const valor = config[nome];
  if (typeof valor !== 'string' || valor.trim() === '') {
    throw new Error(
      `${nome} não definida. Copie backend/.env.example para backend/.env.`,
    );
  }
  return valor;
}

function opcional(
  config: Record<string, unknown>,
  nome: string,
  padrao: string,
): string {
  const valor = config[nome];
  return typeof valor === 'string' && valor.trim() !== '' ? valor : padrao;
}

/**
 * Valida as variáveis de ambiente na inicialização.
 * Se algo obrigatório faltar, a aplicação nem sobe — o erro aparece logo.
 */
export function validateEnv(config: Record<string, unknown>): Env {
  const databaseUrl = obrigatoria(config, 'DATABASE_URL');

  const port = Number(config['PORT'] ?? 3000);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`PORT inválida: ${String(config['PORT'])}`);
  }

  const jwtSecret = obrigatoria(config, 'JWT_SECRET');
  if (jwtSecret.length < 32) {
    throw new Error('JWT_SECRET precisa ter pelo menos 32 caracteres.');
  }

  const jwtExpiresIn = opcional(config, 'JWT_EXPIRES_IN', '8h');
  if (!/^\d+[smhd]$/.test(jwtExpiresIn)) {
    throw new Error(
      `JWT_EXPIRES_IN inválida: "${jwtExpiresIn}" (use ex.: 30m, 8h, 1d)`,
    );
  }

  const corsOrigin = opcional(config, 'CORS_ORIGIN', 'http://localhost:5173')
    .split(',')
    .map((origem) => origem.trim())
    .filter(Boolean);

  const proxies = opcional(config, 'PROXIES_CONFIAVEIS', '0').trim();
  if (!/^\d+$/.test(proxies)) {
    throw new Error(
      `PROXIES_CONFIAVEIS inválida: "${proxies}" (use 0, 1, 2...)`,
    );
  }

  const adminEmail = opcional(config, 'ADMIN_EMAIL', '').trim().toLowerCase();
  const adminSenha = opcional(config, 'ADMIN_SENHA', '');
  if (Boolean(adminEmail) !== Boolean(adminSenha)) {
    throw new Error(
      'Defina ADMIN_EMAIL e ADMIN_SENHA juntos (ou nenhum dos dois).',
    );
  }
  if (adminSenha && adminSenha.length < 8) {
    throw new Error('ADMIN_SENHA precisa ter pelo menos 8 caracteres.');
  }

  return {
    DATABASE_URL: databaseUrl,
    PORT: port,
    JWT_SECRET: jwtSecret,
    JWT_EXPIRES_IN: jwtExpiresIn,
    CORS_ORIGIN: corsOrigin,
    PROXIES_CONFIAVEIS: Number(proxies),
    ...(adminEmail && { ADMIN_EMAIL: adminEmail, ADMIN_SENHA: adminSenha }),
  };
}
