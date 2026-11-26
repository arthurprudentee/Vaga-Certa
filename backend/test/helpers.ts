import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { hash } from 'bcryptjs';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configurarApp } from '../src/app.setup';
import type { PapelUsuario } from '../src/domain';
import { PrismaService } from '../src/prisma/prisma.service';

/** Sobe a aplicação completa, com a mesma configuração do main.ts. */
export async function criarApp(): Promise<{
  app: INestApplication<App>;
  prisma: PrismaService;
}> {
  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleFixture.createNestApplication<INestApplication<App>>();
  configurarApp(app);
  await app.init();
  return { app, prisma: app.get(PrismaService) };
}

/** Cria um usuário direto no banco e devolve o token de login dele. */
export async function criarUsuarioComToken(
  app: INestApplication<App>,
  prisma: PrismaService,
  email: string,
  papel: PapelUsuario,
): Promise<string> {
  const senha = 'senha-de-teste-123';
  await prisma.usuario.create({
    data: {
      nome: `Teste ${papel}`,
      email,
      senhaHash: await hash(senha, 10),
      papel,
    },
  });
  const res = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ email, senha });
  return (res.body as { accessToken: string }).accessToken;
}

/** Gera um CPF válido aleatório. */
export function gerarCpf(): string {
  const base = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  const digito = (numeros: number[]) => {
    const soma = numeros.reduce(
      (acc, n, i) => acc + n * (numeros.length + 1 - i),
      0,
    );
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  const d1 = digito(base);
  const d2 = digito([...base, d1]);
  return [...base, d1, d2].join('');
}

/** Gera uma placa Mercosul aleatória (ex.: QXZ4B87). */
export function gerarPlaca(): string {
  const letra = () => String.fromCharCode(65 + Math.floor(Math.random() * 26));
  const digito = () => String(Math.floor(Math.random() * 10));
  return `${letra()}${letra()}${letra()}${digito()}${letra()}${digito()}${digito()}`;
}
