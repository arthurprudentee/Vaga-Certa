import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import type { MapaEstacionamento } from '../src/domain';
import { Prisma } from '../src/generated/prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';
import { criarApp, criarUsuarioComToken } from './helpers';

const id = Date.now().toString(36).toUpperCase().slice(-6);
const prefixoEmail = `e2e-mapa-${id.toLowerCase()}`;
const prefixoVaga = `P${id}`;

describe('Mapa do estacionamento (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let admin: string;
  let porteiro: string;
  let vagaA: string;
  let vagaB: string;
  /** Mapa que já existia no banco, para devolver no fim (o mapa é único). */
  let mapaOriginal: Prisma.MapaEstacionamentoGetPayload<object> | null;

  const api = () => request(app.getHttpServer());
  const como = (token: string) => ({ Authorization: `Bearer ${token}` });
  const salvar = (token: string, corpo: object) =>
    api().put('/api/mapa').set(como(token)).send(corpo);

  beforeAll(async () => {
    ({ app, prisma } = await criarApp());
    mapaOriginal = await prisma.mapaEstacionamento.findUnique({
      where: { id: 1 },
    });
    admin = await criarUsuarioComToken(
      app,
      prisma,
      `${prefixoEmail}-admin@teste.com`,
      'administrador',
    );
    porteiro = await criarUsuarioComToken(
      app,
      prisma,
      `${prefixoEmail}-porteiro@teste.com`,
      'porteiro',
    );
    vagaA = (
      await prisma.vaga.create({
        data: { numero: `${prefixoVaga}-A`, tipo: 'carro' },
      })
    ).id;
    vagaB = (
      await prisma.vaga.create({
        data: { numero: `${prefixoVaga}-B`, tipo: 'moto' },
      })
    ).id;
  });

  afterAll(async () => {
    if (mapaOriginal) {
      await prisma.mapaEstacionamento.update({
        where: { id: 1 },
        data: {
          linhas: mapaOriginal.linhas,
          colunas: mapaOriginal.colunas,
          celulas: mapaOriginal.celulas as Prisma.InputJsonValue,
        },
      });
    } else {
      await prisma.mapaEstacionamento.deleteMany();
    }
    await prisma.vaga.deleteMany({
      where: { numero: { startsWith: prefixoVaga } },
    });
    await prisma.usuario.deleteMany({
      where: { email: { startsWith: prefixoEmail } },
    });
    await app.close();
  });

  it('porteiro consulta o mapa', async () => {
    const res = await api().get('/api/mapa').set(como(porteiro)).expect(200);
    const mapa = res.body as MapaEstacionamento;
    expect(mapa.linhas).toBeGreaterThan(0);
    expect(Array.isArray(mapa.celulas)).toBe(true);
  });

  it('sem login → 401; porteiro não altera → 403', async () => {
    await api().get('/api/mapa').expect(401);
    await salvar(porteiro, { linhas: 2, colunas: 2, celulas: [] }).expect(403);
  });

  it('admin salva: quadros voltam em ordem de leitura e o GET devolve o mesmo', async () => {
    const res = await salvar(admin, {
      linhas: 3,
      colunas: 4,
      celulas: [
        { linha: 2, coluna: 3, tipo: 'saida' },
        { linha: 1, coluna: 0, tipo: 'corredor' },
        { linha: 0, coluna: 1, tipo: 'vaga', vagaId: vagaB },
        { linha: 0, coluna: 0, tipo: 'vaga', vagaId: vagaA },
        { linha: 1, coluna: 3, tipo: 'entrada' },
      ],
    }).expect(200);
    const salvo = res.body as MapaEstacionamento;
    expect(salvo.celulas.map((c) => `${c.linha}:${c.coluna}`)).toEqual([
      '0:0',
      '0:1',
      '1:0',
      '1:3',
      '2:3',
    ]);
    expect(salvo.atualizadoEm).toEqual(expect.any(String));

    const lido = await api().get('/api/mapa').set(como(porteiro)).expect(200);
    expect(lido.body).toEqual(salvo);
  });

  it('valida: fora da grade, vaga repetida, grade grande demais, campo desconhecido', async () => {
    const fora = await salvar(admin, {
      linhas: 2,
      colunas: 2,
      celulas: [{ linha: 5, coluna: 0, tipo: 'corredor' }],
    }).expect(400);
    expect(JSON.stringify(fora.body)).toContain('fora da grade');

    const repetida = await salvar(admin, {
      linhas: 2,
      colunas: 2,
      celulas: [
        { linha: 0, coluna: 0, tipo: 'vaga', vagaId: vagaA },
        { linha: 0, coluna: 1, tipo: 'vaga', vagaId: vagaA },
      ],
    }).expect(400);
    expect(JSON.stringify(repetida.body)).toContain('mais de uma vez');

    await salvar(admin, { linhas: 41, colunas: 2, celulas: [] }).expect(400);
    await salvar(admin, {
      linhas: 2,
      colunas: 2,
      celulas: [{ linha: 0, coluna: 0, tipo: 'pilar' }],
    }).expect(400);
    await salvar(admin, {
      linhas: 2,
      colunas: 2,
      celulas: [],
      cor: 'azul',
    }).expect(400);
  });

  it('vaga excluída some do mapa na leitura', async () => {
    await prisma.vaga.delete({ where: { id: vagaB } });
    const res = await api().get('/api/mapa').set(como(admin)).expect(200);
    const mapa = res.body as MapaEstacionamento;
    expect(mapa.celulas.some((c) => c.vagaId === vagaB)).toBe(false);
    expect(mapa.celulas.some((c) => c.vagaId === vagaA)).toBe(true);
  });
});
