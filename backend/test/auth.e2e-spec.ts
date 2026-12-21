import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { hash } from 'bcryptjs';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configurarApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';

// Emails únicos por execução, para não colidir com dados existentes no banco.
const prefixo = `e2e-${Date.now()}`;
const admin = { email: `${prefixo}-admin@teste.com`, senha: 'senha-admin-123' };
const porteiro = {
  nome: 'Porteiro E2E',
  email: `${prefixo}-porteiro@teste.com`,
  senha: 'senha-porteiro-123',
  papel: 'porteiro',
};

interface RespostaLogin {
  accessToken: string;
  usuario: { id: string; email: string; papel: string };
}

describe('Autenticação e usuários (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let tokenAdmin: string;
  let idAdmin: string;

  async function login(email: string, senha: string) {
    return request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email, senha });
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configurarApp(app);
    await app.init();

    prisma = app.get(PrismaService);
    const criado = await prisma.usuario.create({
      data: {
        nome: 'Admin E2E',
        email: admin.email,
        senhaHash: await hash(admin.senha, 10),
        papel: 'administrador',
      },
    });
    idAdmin = criado.id;
  });

  afterAll(async () => {
    await prisma.usuario.deleteMany({
      where: { email: { startsWith: prefixo } },
    });
    await app.close();
  });

  describe('rotas públicas e proteção', () => {
    it('GET /api/health é público', () => {
      return request(app.getHttpServer())
        .get('/api/health')
        .expect(200)
        .expect({ status: 'ok', banco: 'ok' });
    });

    it('rota protegida sem token → 401', () => {
      return request(app.getHttpServer()).get('/api/auth/me').expect(401);
    });

    it('rota protegida com token inválido → 401', () => {
      return request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', 'Bearer token-falso')
        .expect(401);
    });
  });

  describe('login', () => {
    it('email inválido → 400 (validação)', async () => {
      const res = await login('nao-e-email', 'x');
      expect(res.status).toBe(400);
    });

    it('campos extras no corpo → 400', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: admin.email, senha: admin.senha, papel: 'hacker' });
      expect(res.status).toBe(400);
    });

    it('senha errada → 401', async () => {
      const res = await login(admin.email, 'senha-errada');
      expect(res.status).toBe(401);
    });

    it('email inexistente → 401 com a mesma mensagem da senha errada', async () => {
      const inexistente = await login(`${prefixo}-ninguem@teste.com`, 'x');
      const senhaErrada = await login(admin.email, 'senha-errada');
      expect(inexistente.status).toBe(401);
      expect(inexistente.body).toEqual(senhaErrada.body);
    });

    it('credenciais corretas → token; /auth/me devolve o usuário', async () => {
      const res = await login(admin.email.toUpperCase(), admin.senha);
      expect(res.status).toBe(200);
      const body = res.body as RespostaLogin;
      expect(body.accessToken).toEqual(expect.any(String));
      expect(body.usuario).toMatchObject({
        email: admin.email,
        papel: 'administrador',
      });
      tokenAdmin = body.accessToken;

      const me = await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .expect(200);
      expect(me.body).toMatchObject({ id: idAdmin, email: admin.email });
      expect(me.body).not.toHaveProperty('senhaHash');
    });
  });

  describe('limite de tentativas', () => {
    it('5 senhas erradas → 429 com Retry-After, sem afetar outros emails', async () => {
      const alvo = `${prefixo}-alvo@teste.com`;
      for (let i = 0; i < 5; i++) {
        expect((await login(alvo, 'senha-errada')).status).toBe(401);
      }
      const bloqueado = await login(alvo, 'senha-errada');
      expect(bloqueado.status).toBe(429);
      expect(Number(bloqueado.headers['retry-after'])).toBeGreaterThan(0);

      expect((await login(admin.email, admin.senha)).status).toBe(200);
    });
  });

  describe('usuários (somente admin)', () => {
    let idPorteiro: string;
    let tokenPorteiro: string;

    it('admin cria porteiro → 201, sem expor a senha', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/usuarios')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send(porteiro)
        .expect(201);
      expect(res.body).toMatchObject({
        email: porteiro.email,
        papel: 'porteiro',
        ativo: true,
      });
      expect(res.body).not.toHaveProperty('senhaHash');
      idPorteiro = (res.body as { id: string }).id;
    });

    it('email duplicado → 409', () => {
      return request(app.getHttpServer())
        .post('/api/usuarios')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send(porteiro)
        .expect(409);
    });

    it('senha curta → 400', () => {
      return request(app.getHttpServer())
        .post('/api/usuarios')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({ ...porteiro, email: `${prefixo}-x@teste.com`, senha: '123' })
        .expect(400);
    });

    it('porteiro faz login, mas não acessa /usuarios → 403', async () => {
      const res = await login(porteiro.email, porteiro.senha);
      expect(res.status).toBe(200);
      tokenPorteiro = (res.body as RespostaLogin).accessToken;

      await request(app.getHttpServer())
        .get('/api/usuarios')
        .set('Authorization', `Bearer ${tokenPorteiro}`)
        .expect(403);
    });

    it('admin não pode desativar a si mesmo → 400', () => {
      return request(app.getHttpServer())
        .patch(`/api/usuarios/${idAdmin}`)
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({ ativo: false })
        .expect(400);
    });

    it('porteiro desativado perde o acesso na hora, mesmo com token válido', async () => {
      await request(app.getHttpServer())
        .patch(`/api/usuarios/${idPorteiro}`)
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({ ativo: false })
        .expect(200);

      await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${tokenPorteiro}`)
        .expect(401);

      const relogin = await login(porteiro.email, porteiro.senha);
      expect(relogin.status).toBe(401);
    });
  });
});
