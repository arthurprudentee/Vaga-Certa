export interface Env {
  DATABASE_URL: string;
  PORT: number;
}

/**
 * Valida as variáveis de ambiente na inicialização.
 * Se algo obrigatório faltar, a aplicação nem sobe — o erro aparece logo.
 */
export function validateEnv(config: Record<string, unknown>): Env {
  const databaseUrl = config['DATABASE_URL'];
  if (typeof databaseUrl !== 'string' || databaseUrl.trim() === '') {
    throw new Error(
      'DATABASE_URL não definida. Copie backend/.env.example para backend/.env.',
    );
  }

  const port = Number(config['PORT'] ?? 3000);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`PORT inválida: ${String(config['PORT'])}`);
  }

  return { DATABASE_URL: databaseUrl, PORT: port };
}
