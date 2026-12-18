import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import type {
  ContratoComMensalidades,
  ContratoMensalista,
  MensalistaDoVeiculo,
  PreviaSaida,
  RegistroDetalhado,
  TurnoCaixa,
} from '../src/domain';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  criarApp,
  criarUsuarioComToken,
  gerarCpf,
  gerarPlaca,
} from './helpers';

const id = Date.now().toString(36).toUpperCase().slice(-6);
const prefixoEmail = `e2e-me-${id.toLowerCase()}`;
const prefixoVaga = `ME${id}`;
const MES_MS = 31 * 86_400_000;

describe('Mensalistas (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let admin: string;
  let porteiro: string;

  const cpfs = [gerarCpf(), gerarCpf(), gerarCpf()];
  const placas = [gerarPlaca(), gerarPlaca(), gerarPlaca(), gerarPlaca()];
  const clienteIds: string[] = [];
  const veiculoIds: string[] = [];
  const vagaIds: string[] = [];
  let contrato: ContratoMensalista;

  const api = () => request(app.getHttpServer());
  const como = (token: string) => ({ Authorization: `Bearer ${token}` });

  async function estacionar(
    placa: string,
    vagaId: string,
    minutosAtras = 0,
  ): Promise<RegistroDetalhado> {
    const res = await api()
      .post('/api/registros/entrada')
      .set(como(porteiro))
      .send({ placa, vagaId })
      .expect(201);
    const registro = res.body as RegistroDetalhado;
    if (minutosAtras) {
      await prisma.registro.update({
        where: { id: registro.id },
        data: { entrada: new Date(Date.now() - minutosAtras * 60_000) },
      });
    }
    return registro;
  }
  const previa = async (registroId: string) =>
    (
      await api()
        .get(`/api/registros/${registroId}/valor`)
        .set(como(porteiro))
        .expect(200)
    ).body as PreviaSaida;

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
    for (const [i, cpf] of cpfs.entries()) {
      const cliente = await prisma.cliente.create({
        data: { nome: `Mensalista E2E ${i}`, cpf, telefone: '11999990000' },
      });
      clienteIds.push(cliente.id);
    }
    // Cliente 0: dois veículos; cliente 1: um; cliente 2: um.
    const donos = [0, 0, 1, 2];
    for (const [i, placa] of placas.entries()) {
      const veiculo = await prisma.veiculo.create({
        data: { placa, tipo: 'carro', clienteId: clienteIds[donos[i]] },
      });
      veiculoIds.push(veiculo.id);
    }
    for (let i = 1; i <= 3; i++) {
      const vaga = await prisma.vaga.create({
        data: { numero: `${prefixoVaga}-${i}`, tipo: 'carro' },
      });
      vagaIds.push(vaga.id);
    }
  });

  afterAll(async () => {
    await prisma.registro.deleteMany({ where: { vagaId: { in: vagaIds } } });
    await prisma.mensalidade.deleteMany({
      where: { contrato: { clienteId: { in: clienteIds } } },
    });
    await prisma.contrato.deleteMany({
      where: { clienteId: { in: clienteIds } },
    });
    await prisma.caixa.deleteMany({
      where: { usuario: { email: { startsWith: prefixoEmail } } },
    });
    await prisma.veiculo.deleteMany({ where: { id: { in: veiculoIds } } });
    await prisma.cliente.deleteMany({ where: { id: { in: clienteIds } } });
    await prisma.vaga.deleteMany({ where: { id: { in: vagaIds } } });
    await prisma.usuario.deleteMany({
      where: { email: { startsWith: prefixoEmail } },
    });
    await app.close();
  });

  describe('contrato', () => {
    it('porteiro não cria contrato → 403', async () => {
      await api()
        .post('/api/mensalistas')
        .set(como(porteiro))
        .send({
          clienteId: clienteIds[0],
          veiculoIds: [veiculoIds[0]],
          valorMensal: 300,
          inicio: new Date().toISOString(),
        })
        .expect(403);
    });

    it('veículo de outro cliente → 400', async () => {
      await api()
        .post('/api/mensalistas')
        .set(como(admin))
        .send({
          clienteId: clienteIds[0],
          veiculoIds: [veiculoIds[2]],
          valorMensal: 300,
          inicio: new Date().toISOString(),
        })
        .expect(400);
    });

    it('admin cria: sem pagamento, vence no início e já está na carência', async () => {
      const res = await api()
        .post('/api/mensalistas')
        .set(como(admin))
        .send({
          clienteId: clienteIds[0],
          veiculoIds: [veiculoIds[0], veiculoIds[1]],
          valorMensal: 300,
          inicio: new Date(Date.now() - 60_000).toISOString(),
        })
        .expect(201);
      contrato = res.body as ContratoMensalista;
      expect(contrato).toMatchObject({
        valorMensal: 300,
        carenciaDias: 5,
        situacao: 'carencia',
      });
      expect(contrato.pagoAte).toBe(contrato.inicio);
      expect(contrato.veiculos.map((v) => v.id).sort()).toEqual(
        [veiculoIds[0], veiculoIds[1]].sort(),
      );
    });

    it('segundo contrato ativo para o mesmo cliente → 409', async () => {
      await api()
        .post('/api/mensalistas')
        .set(como(admin))
        .send({
          clienteId: clienteIds[0],
          veiculoIds: [veiculoIds[0]],
          valorMensal: 300,
          inicio: new Date().toISOString(),
        })
        .expect(409);
    });
  });

  describe('mensalidade no caixa', () => {
    it('sem caixa aberto → 409', async () => {
      const res = await api()
        .post(`/api/mensalistas/${contrato.id}/mensalidades`)
        .set(como(porteiro))
        .send({ meses: 1, formaPagamento: 'dinheiro' })
        .expect(409);
      expect((res.body as { message: string }).message).toContain(
        'Abra o seu caixa',
      );
    });

    it('com caixa aberto: 1 mês deixa em dia e entra nos totais do turno', async () => {
      await api()
        .post('/api/caixas/abrir')
        .set(como(porteiro))
        .send({ fundoTroco: 50 })
        .expect(201);
      const res = await api()
        .post(`/api/mensalistas/${contrato.id}/mensalidades`)
        .set(como(porteiro))
        .send({ meses: 1, formaPagamento: 'dinheiro' })
        .expect(201);
      const pago = res.body as ContratoComMensalidades;
      expect(pago.situacao).toBe('em_dia');
      expect(pago.mensalidades).toHaveLength(1);
      expect(pago.mensalidades[0]).toMatchObject({
        meses: 1,
        valor: 300,
        formaPagamento: 'dinheiro',
        periodoInicio: contrato.inicio,
        periodoFim: pago.pagoAte,
      });
      expect(new Date(pago.pagoAte).getTime()).toBeGreaterThan(
        new Date(contrato.inicio).getTime() + 27 * 86_400_000,
      );

      const caixa = (
        await api().get('/api/caixas/atual').set(como(porteiro)).expect(200)
      ).body as { caixa: TurnoCaixa };
      expect(caixa.caixa.totais.mensalidades).toEqual({
        saidas: 1,
        total: 300,
      });
      expect(caixa.caixa.totais.dinheiroEsperado).toBe(350);
    });
  });

  describe('entrada e saída do mensalista', () => {
    let registroA: RegistroDetalhado;

    it('consulta da entrada mostra o contrato do veículo', async () => {
      const res = await api()
        .get(`/api/mensalistas/veiculo/${veiculoIds[0]}`)
        .set(como(porteiro))
        .expect(200);
      const info = res.body as MensalistaDoVeiculo;
      expect(info.contrato?.id).toBe(contrato.id);
      expect(info.outroVeiculoEstacionado).toBeUndefined();
    });

    it('primeiro veículo entra ligado ao contrato; o segundo, como avulso', async () => {
      registroA = await estacionar(placas[0], vagaIds[0], 180);
      expect(registroA.contratoId).toBe(contrato.id);

      const registroB = await estacionar(placas[1], vagaIds[1]);
      expect(registroB.contratoId).toBeUndefined();
      const info = (
        await api()
          .get(`/api/mensalistas/veiculo/${veiculoIds[1]}`)
          .set(como(porteiro))
          .expect(200)
      ).body as MensalistaDoVeiculo;
      expect(info.outroVeiculoEstacionado).toBe(placas[0]);

      await api()
        .post(`/api/registros/${registroB.id}/cancelar`)
        .set(como(admin))
        .expect(200);
    });

    it('prévia: em dia, isento, valor zero mesmo após 3h', async () => {
      const p = await previa(registroA.id);
      expect(p.valor).toBe(0);
      expect(p.mensalista).toMatchObject({
        contratoId: contrato.id,
        situacao: 'em_dia',
        isento: true,
      });
    });

    it('não encerra o contrato com veículo estacionado como mensalista → 409', async () => {
      await api()
        .post(`/api/mensalistas/${contrato.id}/encerrar`)
        .set(como(admin))
        .expect(409);
    });

    it('saída sem cobrança e sem forma de pagamento', async () => {
      const res = await api()
        .post(`/api/registros/${registroA.id}/saida`)
        .set(como(porteiro))
        .send({ valorConfirmado: 0 })
        .expect(200);
      expect((res.body as RegistroDetalhado).valorCobrado).toBe(0);
    });

    it('encerrado: some dos ativos e o veículo volta a entrar como avulso', async () => {
      const res = await api()
        .post(`/api/mensalistas/${contrato.id}/encerrar`)
        .set(como(admin))
        .expect(200);
      expect((res.body as ContratoMensalista).situacao).toBe('encerrado');

      const ativos = (
        await api()
          .get(
            `/api/mensalistas?busca=${encodeURIComponent('Mensalista E2E 0')}`,
          )
          .set(como(porteiro))
          .expect(200)
      ).body as { itens: ContratoMensalista[] };
      expect(ativos.itens.map((c) => c.id)).not.toContain(contrato.id);

      const registro = await estacionar(placas[0], vagaIds[0]);
      expect(registro.contratoId).toBeUndefined();
      await api()
        .post(`/api/registros/${registro.id}/cancelar`)
        .set(como(admin))
        .expect(200);
    });
  });

  describe('mensalidade atrasada', () => {
    let atrasado: ContratoMensalista;
    let registro: RegistroDetalhado;

    it('contrato iniciado há 2 meses, sem pagamento e sem carência: atrasado', async () => {
      const res = await api()
        .post('/api/mensalistas')
        .set(como(admin))
        .send({
          clienteId: clienteIds[1],
          veiculoIds: [veiculoIds[2]],
          valorMensal: 200,
          carenciaDias: 0,
          inicio: new Date(Date.now() - 2 * MES_MS).toISOString(),
        })
        .expect(201);
      atrasado = res.body as ContratoMensalista;
      expect(atrasado.situacao).toBe('atrasado');

      const lista = (
        await api()
          .get('/api/mensalistas?situacao=atrasado&porPagina=100')
          .set(como(porteiro))
          .expect(200)
      ).body as { itens: ContratoMensalista[] };
      expect(lista.itens.map((c) => c.id)).toContain(atrasado.id);
    });

    it('entra ligado ao contrato, mas a prévia cobra como avulso', async () => {
      registro = await estacionar(placas[2], vagaIds[2], 90);
      expect(registro.contratoId).toBe(atrasado.id);
      const p = await previa(registro.id);
      expect(p.valor).toBeGreaterThan(0);
      expect(p.mensalista).toMatchObject({
        situacao: 'atrasado',
        isento: false,
      });
    });

    it('quitando os meses em aberto antes de sair, a saída fica isenta', async () => {
      const res = await api()
        .post(`/api/mensalistas/${atrasado.id}/mensalidades`)
        .set(como(porteiro))
        .send({ meses: 3, formaPagamento: 'pix' })
        .expect(201);
      expect((res.body as ContratoComMensalidades).situacao).toBe('em_dia');

      const p = await previa(registro.id);
      expect(p.valor).toBe(0);
      expect(p.mensalista?.isento).toBe(true);
    });

    it('pagamento é validado: meses entre 1 e 12 → 400', async () => {
      await api()
        .post(`/api/mensalistas/${atrasado.id}/mensalidades`)
        .set(como(porteiro))
        .send({ meses: 0, formaPagamento: 'pix' })
        .expect(400);
    });
  });
});
