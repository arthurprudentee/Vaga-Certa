import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import type {
  Cliente,
  ClienteDetalhado,
  Pagina,
  ResumoVagas,
  Vaga,
  Veiculo,
  VeiculoDetalhado,
} from '../src/domain';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  criarApp,
  criarUsuarioComToken,
  gerarCpf,
  gerarPlaca,
} from './helpers';

// Identificadores únicos por execução, para não colidir com dados existentes.
const id = Date.now().toString(36).toUpperCase().slice(-6);
const prefixoEmail = `e2e-cad-${id.toLowerCase()}`;
const prefixoVaga = `T${id}`; // vagas: T<id>-1, T<id>-2 ...

describe('Cadastros: vagas, clientes e veículos (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let admin: string;
  let porteiro: string;
  const placasCriadas: string[] = [];
  const cpfsCriados: string[] = [];

  const api = () => request(app.getHttpServer());
  const como = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    ({ app, prisma } = await criarApp());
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
  });

  afterAll(async () => {
    await prisma.registro.deleteMany({
      where: { vaga: { numero: { startsWith: prefixoVaga } } },
    });
    await prisma.veiculo.deleteMany({
      where: { placa: { in: placasCriadas } },
    });
    await prisma.cliente.deleteMany({ where: { cpf: { in: cpfsCriados } } });
    await prisma.vaga.deleteMany({
      where: { numero: { startsWith: prefixoVaga } },
    });
    await prisma.usuario.deleteMany({
      where: { email: { startsWith: prefixoEmail } },
    });
    await app.close();
  });

  // ------------------------------------------------------------------
  describe('vagas', () => {
    let vaga: Vaga;

    it('admin cria vaga (número normalizado para maiúsculo)', async () => {
      const res = await api()
        .post('/api/vagas')
        .set(como(admin))
        .send({ numero: ` ${prefixoVaga.toLowerCase()}-1 `, tipo: 'carro' })
        .expect(201);
      vaga = res.body as Vaga;
      expect(vaga).toMatchObject({
        numero: `${prefixoVaga}-1`,
        tipo: 'carro',
        status: 'livre',
      });
    });

    it('número duplicado → 409', () => {
      return api()
        .post('/api/vagas')
        .set(como(admin))
        .send({ numero: `${prefixoVaga}-1`, tipo: 'moto' })
        .expect(409);
    });

    it('não aceita criar vaga já "ocupada" → 400', () => {
      return api()
        .post('/api/vagas')
        .set(como(admin))
        .send({ numero: `${prefixoVaga}-2`, tipo: 'carro', status: 'ocupada' })
        .expect(400);
    });

    it('porteiro consulta, mas não cria vaga → 403', async () => {
      await api().get('/api/vagas').set(como(porteiro)).expect(200);
      await api()
        .post('/api/vagas')
        .set(como(porteiro))
        .send({ numero: `${prefixoVaga}-3`, tipo: 'carro' })
        .expect(403);
    });

    it('filtra por status e tipo', async () => {
      const res = await api()
        .get('/api/vagas?status=livre&tipo=carro')
        .set(como(porteiro))
        .expect(200);
      const vagas = res.body as Vaga[];
      expect(vagas.length).toBeGreaterThan(0);
      expect(
        vagas.every((v) => v.status === 'livre' && v.tipo === 'carro'),
      ).toBe(true);
      expect(vagas.some((v) => v.id === vaga.id)).toBe(true);
    });

    it('resumo soma corretamente', async () => {
      const res = await api()
        .get('/api/vagas/resumo')
        .set(como(porteiro))
        .expect(200);
      const r = res.body as ResumoVagas;
      expect(r.total).toBe(r.livre + r.ocupada + r.manutencao);
    });

    it('admin coloca em manutenção e apaga observações com null', async () => {
      await api()
        .patch(`/api/vagas/${vaga.id}`)
        .set(como(admin))
        .send({ status: 'manutencao', observacoes: 'Pintura' })
        .expect(200);
      const res = await api()
        .patch(`/api/vagas/${vaga.id}`)
        .set(como(admin))
        .send({ status: 'livre', observacoes: null })
        .expect(200);
      expect(res.body).toMatchObject({ status: 'livre' });
      expect(res.body).not.toHaveProperty('observacoes');
    });

    it('vaga ocupada não pode mudar status nem tipo → 409', async () => {
      await prisma.vaga.update({
        where: { id: vaga.id },
        data: { status: 'ocupada' },
      });
      await api()
        .patch(`/api/vagas/${vaga.id}`)
        .set(como(admin))
        .send({ status: 'manutencao' })
        .expect(409);
      await api()
        .patch(`/api/vagas/${vaga.id}`)
        .set(como(admin))
        .send({ tipo: 'moto' })
        .expect(409);
      // observações podem mudar mesmo ocupada
      await api()
        .patch(`/api/vagas/${vaga.id}`)
        .set(como(admin))
        .send({ observacoes: 'ok' })
        .expect(200);
      await prisma.vaga.update({
        where: { id: vaga.id },
        data: { status: 'livre' },
      });
    });

    it('id inexistente → 404; id malformado → 400', async () => {
      await api()
        .get('/api/vagas/00000000-0000-4000-8000-000000000000')
        .set(como(admin))
        .expect(404);
      await api().get('/api/vagas/abc').set(como(admin)).expect(400);
    });
  });

  // ------------------------------------------------------------------
  describe('clientes e veículos', () => {
    let cliente: Cliente;
    let veiculo: Veiculo;
    const cpf = gerarCpf();
    const placa = gerarPlaca();

    it('porteiro cadastra cliente com CPF e telefone mascarados', async () => {
      cpfsCriados.push(cpf);
      const cpfMascarado = `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`;
      const res = await api()
        .post('/api/clientes')
        .set(como(porteiro))
        .send({
          nome: 'Maria E2E',
          cpf: cpfMascarado,
          telefone: '(11) 98888-7777',
          email: ' Maria@Teste.COM ',
        })
        .expect(201);
      cliente = res.body as Cliente;
      expect(cliente).toMatchObject({
        cpf,
        telefone: '11988887777',
        email: 'maria@teste.com',
      });
    });

    it('CPF inválido → 400; CPF duplicado → 409', async () => {
      await api()
        .post('/api/clientes')
        .set(como(porteiro))
        .send({ nome: 'X', cpf: '11111111111', telefone: '11988887777' })
        .expect(400);
      await api()
        .post('/api/clientes')
        .set(como(porteiro))
        .send({ nome: 'Outra', cpf, telefone: '11988887777' })
        .expect(409);
    });

    it('busca cliente por nome e por início do CPF', async () => {
      const porNome = await api()
        .get('/api/clientes?busca=maria e2e')
        .set(como(porteiro))
        .expect(200);
      expect(
        (porNome.body as Pagina<Cliente>).itens.some(
          (c) => c.id === cliente.id,
        ),
      ).toBe(true);

      const porCpf = await api()
        .get(`/api/clientes?busca=${cpf.slice(0, 3)}.${cpf.slice(3, 6)}`)
        .set(como(porteiro))
        .expect(200);
      expect(
        (porCpf.body as Pagina<Cliente>).itens.some((c) => c.id === cliente.id),
      ).toBe(true);
    });

    it('paginação respeita porPagina e valida limites', async () => {
      const res = await api()
        .get('/api/clientes?pagina=1&porPagina=1')
        .set(como(porteiro))
        .expect(200);
      const pagina = res.body as Pagina<Cliente>;
      expect(pagina.itens.length).toBeLessThanOrEqual(1);
      expect(pagina).toMatchObject({ pagina: 1, porPagina: 1 });

      await api()
        .get('/api/clientes?porPagina=500')
        .set(como(porteiro))
        .expect(400);
    });

    it('porteiro cadastra veículo (placa normalizada)', async () => {
      placasCriadas.push(placa);
      const placaDigitada = `${placa.slice(0, 3).toLowerCase()}-${placa.slice(3)}`;
      const res = await api()
        .post('/api/veiculos')
        .set(como(porteiro))
        .send({
          placa: placaDigitada,
          tipo: 'carro',
          clienteId: cliente.id,
          modelo: 'Gol',
        })
        .expect(201);
      veiculo = res.body as Veiculo;
      expect(veiculo).toMatchObject({ placa, clienteId: cliente.id });
    });

    it('placa inválida → 400; duplicada → 409; cliente inexistente → 400', async () => {
      await api()
        .post('/api/veiculos')
        .set(como(porteiro))
        .send({ placa: 'AB12', tipo: 'carro', clienteId: cliente.id })
        .expect(400);
      await api()
        .post('/api/veiculos')
        .set(como(porteiro))
        .send({ placa, tipo: 'carro', clienteId: cliente.id })
        .expect(409);
      const semDono = gerarPlaca();
      const res = await api()
        .post('/api/veiculos')
        .set(como(porteiro))
        .send({
          placa: semDono,
          tipo: 'carro',
          clienteId: '00000000-0000-4000-8000-000000000000',
        })
        .expect(400);
      expect((res.body as { message: string }).message).toBe(
        'Cliente não encontrado',
      );
    });

    it('busca exata por placa traz o dono', async () => {
      const res = await api()
        .get(`/api/veiculos/placa/${placa.toLowerCase()}`)
        .set(como(porteiro))
        .expect(200);
      expect(res.body as VeiculoDetalhado).toMatchObject({
        id: veiculo.id,
        cliente: { id: cliente.id, nome: 'Maria E2E', cpf },
      });

      await api()
        .get(`/api/veiculos/placa/${gerarPlaca()}`)
        .set(como(porteiro))
        .expect(404);
    });

    it('listagem de veículos busca por parte da placa e filtra por cliente', async () => {
      const res = await api()
        .get(`/api/veiculos?busca=${placa.slice(0, 4)}&clienteId=${cliente.id}`)
        .set(como(porteiro))
        .expect(200);
      const pagina = res.body as Pagina<VeiculoDetalhado>;
      expect(pagina.total).toBe(1);
      expect(pagina.itens[0]).toMatchObject({ id: veiculo.id });
    });

    it('detalhe do cliente lista os veículos', async () => {
      const res = await api()
        .get(`/api/clientes/${cliente.id}`)
        .set(como(porteiro))
        .expect(200);
      const detalhe = res.body as ClienteDetalhado;
      expect(detalhe.veiculos.map((v) => v.id)).toEqual([veiculo.id]);
    });

    it('edita veículo e apaga modelo com null', async () => {
      const res = await api()
        .patch(`/api/veiculos/${veiculo.id}`)
        .set(como(porteiro))
        .send({ cor: 'azul', modelo: null })
        .expect(200);
      expect(res.body).toMatchObject({ cor: 'azul' });
      expect(res.body).not.toHaveProperty('modelo');
    });

    it('porteiro não exclui; cliente com veículo não pode ser excluído', async () => {
      await api()
        .delete(`/api/clientes/${cliente.id}`)
        .set(como(porteiro))
        .expect(403);
      await api()
        .delete(`/api/clientes/${cliente.id}`)
        .set(como(admin))
        .expect(409);
    });

    it('veículo com histórico não pode ser excluído → 409', async () => {
      const vaga = await prisma.vaga.create({
        data: { numero: `${prefixoVaga}-H`, tipo: 'carro' },
      });
      const usuario = await prisma.usuario.findFirstOrThrow({
        where: { email: `${prefixoEmail}-admin@teste.com` },
      });
      await prisma.registro.create({
        data: {
          vagaId: vaga.id,
          veiculoId: veiculo.id,
          usuarioEntradaId: usuario.id,
          status: 'finalizado',
        },
      });
      await api()
        .delete(`/api/veiculos/${veiculo.id}`)
        .set(como(admin))
        .expect(409);
      await api().delete(`/api/vagas/${vaga.id}`).set(como(admin)).expect(409);
      await prisma.registro.deleteMany({ where: { vagaId: vaga.id } });
    });

    it('admin exclui veículo e depois o cliente → 204', async () => {
      await api()
        .delete(`/api/veiculos/${veiculo.id}`)
        .set(como(admin))
        .expect(204);
      await api()
        .delete(`/api/clientes/${cliente.id}`)
        .set(como(admin))
        .expect(204);
      await api()
        .get(`/api/clientes/${cliente.id}`)
        .set(como(admin))
        .expect(404);
    });
  });
});
