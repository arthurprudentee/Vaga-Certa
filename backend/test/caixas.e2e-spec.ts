import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import type { Pagina, RegistroDetalhado, TurnoCaixa } from '../src/domain';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  criarApp,
  criarUsuarioComToken,
  gerarCpf,
  gerarPlaca,
} from './helpers';

const id = Date.now().toString(36).toUpperCase().slice(-6);
const prefixoEmail = `e2e-cx-${id.toLowerCase()}`;
const prefixoVaga = `CX${id}`;

describe('Forma de pagamento e turnos de caixa (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let admin: string;
  let porteiro: string;
  let outroPorteiro: string;
  let vagaId: string;
  let caixa: TurnoCaixa;

  const cpf = gerarCpf();
  const placa = gerarPlaca();

  const api = () => request(app.getHttpServer());
  const como = (token: string) => ({ Authorization: `Bearer ${token}` });

  /** Entrada há `minutos` minutos (carro: R$ 10 a 1ª hora, R$ 5 as demais). */
  async function estacionar(minutos: number): Promise<RegistroDetalhado> {
    const res = await api()
      .post('/api/registros/entrada')
      .set(como(porteiro))
      .send({ placa, vagaId })
      .expect(201);
    const registro = res.body as RegistroDetalhado;
    await prisma.registro.update({
      where: { id: registro.id },
      data: { entrada: new Date(Date.now() - minutos * 60_000) },
    });
    return registro;
  }
  const sair = (registroId: string, corpo: object = {}, token = porteiro) =>
    api()
      .post(`/api/registros/${registroId}/saida`)
      .set(como(token))
      .send(corpo);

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
    outroPorteiro = await criarUsuarioComToken(
      app,
      prisma,
      `${prefixoEmail}-porteiro2@teste.com`,
      'porteiro',
    );
    const cliente = await prisma.cliente.create({
      data: { nome: 'Cliente Caixa E2E', cpf, telefone: '11999990000' },
    });
    await prisma.veiculo.create({
      data: { placa, tipo: 'carro', clienteId: cliente.id },
    });
    vagaId = (
      await prisma.vaga.create({
        data: { numero: `${prefixoVaga}-1`, tipo: 'carro' },
      })
    ).id;
  });

  afterAll(async () => {
    await prisma.registro.deleteMany({ where: { vagaId } });
    await prisma.caixa.deleteMany({
      where: { usuario: { email: { startsWith: prefixoEmail } } },
    });
    await prisma.veiculo.deleteMany({ where: { placa } });
    await prisma.cliente.deleteMany({ where: { cpf } });
    await prisma.vaga.deleteMany({ where: { id: vagaId } });
    await prisma.usuario.deleteMany({
      where: { email: { startsWith: prefixoEmail } },
    });
    await app.close();
  });

  describe('saída sem caixa aberto', () => {
    let registro: RegistroDetalhado;

    it('sem caixa: GET /caixas/atual → { caixa: null }', async () => {
      const res = await api()
        .get('/api/caixas/atual')
        .set(como(porteiro))
        .expect(200);
      expect(res.body).toEqual({ caixa: null });
    });

    it('saída cobrada sem caixa aberto → 409 e o veículo continua estacionado', async () => {
      registro = await estacionar(90);
      const res = await sair(registro.id, { formaPagamento: 'pix' }).expect(
        409,
      );
      expect((res.body as { message: string }).message).toContain(
        'Abra o seu caixa',
      );
      const atual = await prisma.registro.findUniqueOrThrow({
        where: { id: registro.id },
      });
      expect(atual.status).toBe('em_aberto');
    });

    it('saída dentro da tolerância não exige caixa nem forma', async () => {
      await prisma.registro.update({
        where: { id: registro.id },
        data: { entrada: new Date(Date.now() - 5 * 60_000) },
      });
      const res = await sair(registro.id).expect(200);
      const finalizado = res.body as RegistroDetalhado;
      expect(finalizado.valorCobrado).toBe(0);
      expect(finalizado).not.toHaveProperty('formaPagamento');
      expect(finalizado).not.toHaveProperty('caixaId');
    });
  });

  describe('abertura', () => {
    it('valida o fundo de troco → 400', async () => {
      await api()
        .post('/api/caixas/abrir')
        .set(como(porteiro))
        .send({ fundoTroco: -1 })
        .expect(400);
      await api()
        .post('/api/caixas/abrir')
        .set(como(porteiro))
        .send({ fundoTroco: 10.555 })
        .expect(400);
    });

    it('abre com R$ 50 de fundo; segundo caixa do mesmo operador → 409', async () => {
      const res = await api()
        .post('/api/caixas/abrir')
        .set(como(porteiro))
        .send({ fundoTroco: 50 })
        .expect(201);
      caixa = res.body as TurnoCaixa;
      expect(caixa).toMatchObject({
        operador: { nome: 'Teste porteiro' },
        fundoTroco: 50,
        totais: { saidas: 0, recebido: 0, dinheiroEsperado: 50 },
      });
      expect(caixa).not.toHaveProperty('fechadoEm');

      await api()
        .post('/api/caixas/abrir')
        .set(como(porteiro))
        .send({ fundoTroco: 0 })
        .expect(409);
    });

    it('GET /caixas/atual devolve o caixa aberto', async () => {
      const res = await api()
        .get('/api/caixas/atual')
        .set(como(porteiro))
        .expect(200);
      expect((res.body as { caixa: TurnoCaixa }).caixa.id).toBe(caixa.id);
    });
  });

  describe('saídas no caixa', () => {
    it('cobrada sem forma de pagamento → 400; forma inválida → 400', async () => {
      const registro = await estacionar(90);
      await sair(registro.id).expect(400);
      await sair(registro.id, { formaPagamento: 'cheque' }).expect(400);
      // O veículo continua estacionado para o próximo teste.
    });

    it('valor confirmado diferente do calculado → 409 com o valor novo', async () => {
      const [registro] = await prisma.registro.findMany({
        where: { vagaId, status: 'em_aberto' },
      });
      const previa = await api()
        .get(`/api/registros/${registro.id}/valor`)
        .set(como(porteiro))
        .expect(200);
      const valor = (previa.body as { valor: number }).valor;

      const res = await sair(registro.id, {
        formaPagamento: 'dinheiro',
        valorConfirmado: valor + 1,
      }).expect(409);
      expect((res.body as { message: string }).message).toContain(
        'O valor mudou',
      );

      const ok = await sair(registro.id, {
        formaPagamento: 'dinheiro',
        valorConfirmado: valor,
      }).expect(200);
      expect(ok.body).toMatchObject({
        formaPagamento: 'dinheiro',
        caixaId: caixa.id,
      });
    });

    it('mais uma saída em Pix; o caixa soma por forma', async () => {
      const registro = await estacionar(150);
      await sair(registro.id, { formaPagamento: 'pix' }).expect(200);

      const res = await api()
        .get(`/api/caixas/${caixa.id}`)
        .set(como(porteiro))
        .expect(200);
      const { totais } = res.body as TurnoCaixa;
      const dinheiro = totais.porForma.find((f) => f.forma === 'dinheiro')!;
      const pix = totais.porForma.find((f) => f.forma === 'pix')!;
      expect(dinheiro.saidas).toBe(1);
      expect(pix.saidas).toBe(1);
      expect(totais.saidas).toBe(2);
      expect(totais.recebido).toBeCloseTo(dinheiro.total + pix.total, 2);
      expect(totais.dinheiroEsperado).toBeCloseTo(50 + dinheiro.total, 2);
    });

    it('resumo do período traz a divisão por forma de pagamento', async () => {
      const de = new Date(Date.now() - 3_600_000).toISOString();
      const ate = new Date(Date.now() + 3_600_000).toISOString();
      const res = await api()
        .get(`/api/registros/caixa?de=${de}&ate=${ate}`)
        .set(como(porteiro))
        .expect(200);
      const formas = (res.body as { porForma: { forma: string }[] }).porForma;
      expect(formas.map((f) => f.forma)).toEqual([
        'dinheiro',
        'pix',
        'debito',
        'credito',
      ]);
    });
  });

  describe('permissões e fechamento', () => {
    it('outro porteiro não vê nem fecha o caixa → 403; a lista dele vem vazia', async () => {
      await api()
        .get(`/api/caixas/${caixa.id}`)
        .set(como(outroPorteiro))
        .expect(403);
      await api()
        .post(`/api/caixas/${caixa.id}/fechar`)
        .set(como(outroPorteiro))
        .send({ dinheiroContado: 0 })
        .expect(403);
      const res = await api()
        .get('/api/caixas')
        .set(como(outroPorteiro))
        .expect(200);
      expect((res.body as Pagina<TurnoCaixa>).total).toBe(0);
    });

    it('fecha com sobra de R$ 2,00 e grava quem fechou', async () => {
      const atual = await api()
        .get(`/api/caixas/${caixa.id}`)
        .set(como(porteiro))
        .expect(200);
      const esperado = (atual.body as TurnoCaixa).totais.dinheiroEsperado;

      const res = await api()
        .post(`/api/caixas/${caixa.id}/fechar`)
        .set(como(porteiro))
        .send({
          dinheiroContado: esperado + 2,
          observacoes: '  troco a mais  ',
        })
        .expect(200);
      const fechado = res.body as TurnoCaixa;
      expect(fechado).toMatchObject({
        dinheiroContado: esperado + 2,
        observacoes: 'troco a mais',
        fechadoPor: { nome: 'Teste porteiro' },
        totais: { diferenca: 2 },
      });
      expect(fechado.fechadoEm).toEqual(expect.any(String));
    });

    it('fechar de novo → 409; saída cobrada depois do fechamento → 409', async () => {
      await api()
        .post(`/api/caixas/${caixa.id}/fechar`)
        .set(como(porteiro))
        .send({ dinheiroContado: 0 })
        .expect(409);
      const registro = await estacionar(90);
      await sair(registro.id, { formaPagamento: 'credito' }).expect(409);
    });

    it('admin vê os caixas de todos e fecha o de outro operador', async () => {
      const aberto = await api()
        .post('/api/caixas/abrir')
        .set(como(porteiro))
        .send({ fundoTroco: 0 })
        .expect(201);
      const novo = aberto.body as TurnoCaixa;

      const lista = await api()
        .get('/api/caixas?situacao=aberto')
        .set(como(admin))
        .expect(200);
      expect(
        (lista.body as Pagina<TurnoCaixa>).itens.map((c) => c.id),
      ).toContain(novo.id);

      const res = await api()
        .post(`/api/caixas/${novo.id}/fechar`)
        .set(como(admin))
        .send({ dinheiroContado: 0 })
        .expect(200);
      expect((res.body as TurnoCaixa).fechadoPor).toMatchObject({
        nome: 'Teste administrador',
      });
    });

    it('filtro inválido → 400', async () => {
      await api()
        .get('/api/caixas?situacao=pendente')
        .set(como(admin))
        .expect(400);
    });
  });
});
