import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import type {
  Pagina,
  PreviaSaida,
  RegistroDetalhado,
  ResumoCaixa,
  TabelaPreco,
  Vaga,
} from '../src/domain';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  criarApp,
  criarUsuarioComToken,
  gerarCpf,
  gerarPlaca,
} from './helpers';

const id = Date.now().toString(36).toUpperCase().slice(-6);
const prefixoEmail = `e2e-reg-${id.toLowerCase()}`;
const prefixoVaga = `R${id}`;

describe('Entrada, saída e cobrança (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let admin: string;
  let porteiro: string;
  let precoCaminhaoOriginal: TabelaPreco;

  const cpf = gerarCpf();
  const placaCarro = gerarPlaca();
  const placaCarro2 = gerarPlaca();
  const placaMoto = gerarPlaca();
  const vagas: Record<'carro1' | 'carro2' | 'moto' | 'manutencao', Vaga> =
    {} as never;

  const api = () => request(app.getHttpServer());
  const como = (token: string) => ({ Authorization: `Bearer ${token}` });
  const entrada = (token: string, placa: string, vagaId: string) =>
    api()
      .post('/api/registros/entrada')
      .set(como(token))
      .send({ placa, vagaId });
  const statusDaVaga = async (vagaId: string) =>
    (await prisma.vaga.findUniqueOrThrow({ where: { id: vagaId } })).status;
  /** Simula que o veículo entrou há `minutos` minutos. */
  const voltarEntrada = (registroId: string, minutos: number) =>
    prisma.registro.update({
      where: { id: registroId },
      data: { entrada: new Date(Date.now() - minutos * 60_000) },
    });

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
    // Saídas cobradas exigem o caixa do operador aberto.
    await api()
      .post('/api/caixas/abrir')
      .set(como(porteiro))
      .send({ fundoTroco: 0 })
      .expect(201);

    const cliente = await prisma.cliente.create({
      data: { nome: 'Cliente Registros E2E', cpf, telefone: '11999990000' },
    });
    await prisma.veiculo.createMany({
      data: [
        { placa: placaCarro, tipo: 'carro', clienteId: cliente.id },
        { placa: placaCarro2, tipo: 'carro', clienteId: cliente.id },
        { placa: placaMoto, tipo: 'moto', clienteId: cliente.id },
      ],
    });
    const criar = (
      sufixo: string,
      tipo: 'carro' | 'moto',
      manutencao = false,
    ) =>
      prisma.vaga.create({
        data: {
          numero: `${prefixoVaga}-${sufixo}`,
          tipo,
          ...(manutencao && { status: 'manutencao' as const }),
        },
      });
    vagas.carro1 = (await criar('C1', 'carro')) as Vaga;
    vagas.carro2 = (await criar('C2', 'carro')) as Vaga;
    vagas.moto = (await criar('M1', 'moto')) as Vaga;
    vagas.manutencao = (await criar('X1', 'carro', true)) as Vaga;

    const caminhao = await api().get('/api/precos').set(como(admin));
    precoCaminhaoOriginal = (caminhao.body as TabelaPreco[]).find(
      (p) => p.tipo === 'caminhao',
    )!;
  });

  afterAll(async () => {
    const { tipo, ...valores } = precoCaminhaoOriginal;
    await api().put(`/api/precos/${tipo}`).set(como(admin)).send(valores);

    await prisma.registro.deleteMany({
      where: { vaga: { numero: { startsWith: prefixoVaga } } },
    });
    await prisma.veiculo.deleteMany({
      where: { placa: { in: [placaCarro, placaCarro2, placaMoto] } },
    });
    await prisma.cliente.deleteMany({ where: { cpf } });
    await prisma.vaga.deleteMany({
      where: { numero: { startsWith: prefixoVaga } },
    });
    await prisma.caixa.deleteMany({
      where: { usuario: { email: { startsWith: prefixoEmail } } },
    });
    await prisma.usuario.deleteMany({
      where: { email: { startsWith: prefixoEmail } },
    });
    await app.close();
  });

  // ------------------------------------------------------------------
  describe('tabela de preços', () => {
    it('lista os 4 tipos com os valores padrão da migration', async () => {
      const res = await api()
        .get('/api/precos')
        .set(como(porteiro))
        .expect(200);
      const precos = res.body as TabelaPreco[];
      expect(precos.map((p) => p.tipo).sort()).toEqual([
        'caminhao',
        'carro',
        'moto',
        'van',
      ]);
      expect(precos.find((p) => p.tipo === 'carro')).toEqual({
        tipo: 'carro',
        primeiraHora: 10,
        horaAdicional: 5,
        diariaMaxima: 50,
        toleranciaMinutos: 15,
      });
    });

    it('porteiro não altera preço → 403', () => {
      return api()
        .put('/api/precos/caminhao')
        .set(como(porteiro))
        .send({
          primeiraHora: 1,
          horaAdicional: 1,
          diariaMaxima: 1,
          toleranciaMinutos: 0,
        })
        .expect(403);
    });

    it('valida valores: diária menor que 1ª hora, 3 casas decimais, tipo inválido', async () => {
      const valido = {
        primeiraHora: 25,
        horaAdicional: 12.5,
        diariaMaxima: 120,
        toleranciaMinutos: 10,
      };
      await api()
        .put('/api/precos/caminhao')
        .set(como(admin))
        .send({ ...valido, diariaMaxima: 10 })
        .expect(400);
      await api()
        .put('/api/precos/caminhao')
        .set(como(admin))
        .send({ ...valido, horaAdicional: 1.555 })
        .expect(400);
      await api()
        .put('/api/precos/bicicleta')
        .set(como(admin))
        .send(valido)
        .expect(400);
    });

    it('admin altera preço → 200', async () => {
      const res = await api()
        .put('/api/precos/caminhao')
        .set(como(admin))
        .send({
          primeiraHora: 25,
          horaAdicional: 12.5,
          diariaMaxima: 120,
          toleranciaMinutos: 10,
        })
        .expect(200);
      expect(res.body).toMatchObject({ tipo: 'caminhao', horaAdicional: 12.5 });
    });
  });

  // ------------------------------------------------------------------
  describe('entrada', () => {
    it('placa não cadastrada → 404', () => {
      return entrada(porteiro, gerarPlaca(), vagas.carro1.id).expect(404);
    });

    it('carro em vaga de moto → 400', async () => {
      const res = await entrada(porteiro, placaCarro, vagas.moto.id).expect(
        400,
      );
      expect((res.body as { message: string }).message).toContain(
        'é para moto',
      );
    });

    it('vaga em manutenção → 409', () => {
      return entrada(porteiro, placaCarro, vagas.manutencao.id).expect(409);
    });

    it('vaga inexistente → 404', () => {
      return entrada(
        porteiro,
        placaCarro,
        '00000000-0000-4000-8000-000000000000',
      ).expect(404);
    });

    it('nenhuma tentativa falha deixou vaga ocupada', async () => {
      expect(await statusDaVaga(vagas.moto.id)).toBe('livre');
      expect(await statusDaVaga(vagas.carro1.id)).toBe('livre');
    });
  });

  // ------------------------------------------------------------------
  describe('fluxo completo: entrada → prévia → saída', () => {
    let registro: RegistroDetalhado;

    it('porteiro registra entrada (placa digitada com hífen) → 201', async () => {
      const placaDigitada = `${placaCarro.slice(0, 3).toLowerCase()}-${placaCarro.slice(3)}`;
      const res = await entrada(
        porteiro,
        placaDigitada,
        vagas.carro1.id,
      ).expect(201);
      registro = res.body as RegistroDetalhado;
      expect(registro).toMatchObject({
        status: 'em_aberto',
        vaga: { id: vagas.carro1.id, numero: `${prefixoVaga}-C1` },
        veiculo: { placa: placaCarro, tipo: 'carro' },
        cliente: { nome: 'Cliente Registros E2E' },
      });
      expect(registro).not.toHaveProperty('saida');
      expect(registro).not.toHaveProperty('valorCobrado');
      expect(await statusDaVaga(vagas.carro1.id)).toBe('ocupada');
    });

    it('mesmo veículo em outra vaga → 409 informando onde está', async () => {
      const res = await entrada(porteiro, placaCarro, vagas.carro2.id).expect(
        409,
      );
      expect((res.body as { message: string }).message).toContain(
        `${prefixoVaga}-C1`,
      );
      expect(await statusDaVaga(vagas.carro2.id)).toBe('livre');
    });

    it('outro veículo na vaga ocupada → 409', () => {
      return entrada(porteiro, placaCarro2, vagas.carro1.id).expect(409);
    });

    it('não dá para mudar o tipo do veículo estacionado → 409', () => {
      return api()
        .patch(`/api/veiculos/${registro.veiculoId}`)
        .set(como(admin))
        .send({ tipo: 'van' })
        .expect(409);
    });

    it('prévia após 2h30 → R$ 20,00 (1ª hora + 2 frações)', async () => {
      await voltarEntrada(registro.id, 150);
      const res = await api()
        .get(`/api/registros/${registro.id}/valor`)
        .set(como(porteiro))
        .expect(200);
      const previa = res.body as PreviaSaida;
      expect(previa.valor).toBe(20);
      expect(previa.minutos).toBeGreaterThanOrEqual(150);
      expect(previa.minutos).toBeLessThanOrEqual(151);
      expect(await statusDaVaga(vagas.carro1.id)).toBe('ocupada'); // prévia não grava
    });

    it('saída → finalizado, R$ 20,00 cobrado e vaga liberada', async () => {
      const res = await api()
        .post(`/api/registros/${registro.id}/saida`)
        .set(como(porteiro))
        .send({ formaPagamento: 'pix', valorConfirmado: 20 })
        .expect(200);
      const finalizado = res.body as RegistroDetalhado;
      expect(finalizado).toMatchObject({
        status: 'finalizado',
        valorCobrado: 20,
        formaPagamento: 'pix',
      });
      expect(finalizado.saida).toEqual(expect.any(String));
      expect(finalizado.usuarioSaidaId).toEqual(expect.any(String));
      expect(await statusDaVaga(vagas.carro1.id)).toBe('livre');
    });

    it('saída repetida e prévia de registro fechado → 409', async () => {
      await api()
        .post(`/api/registros/${registro.id}/saida`)
        .set(como(porteiro))
        .expect(409);
      await api()
        .get(`/api/registros/${registro.id}/valor`)
        .set(como(porteiro))
        .expect(409);
    });

    it('depois da saída, o tipo do veículo pode mudar e voltar', async () => {
      await api()
        .patch(`/api/veiculos/${registro.veiculoId}`)
        .set(como(admin))
        .send({ tipo: 'van' })
        .expect(200);
      await api()
        .patch(`/api/veiculos/${registro.veiculoId}`)
        .set(como(admin))
        .send({ tipo: 'carro' })
        .expect(200);
    });
  });

  // ------------------------------------------------------------------
  describe('regras de cobrança no fluxo real', () => {
    it('saída dentro da tolerância → R$ 0,00', async () => {
      const res = await entrada(porteiro, placaMoto, vagas.moto.id).expect(201);
      const reg = res.body as RegistroDetalhado;
      await voltarEntrada(reg.id, 10);
      const saida = await api()
        .post(`/api/registros/${reg.id}/saida`)
        .set(como(porteiro))
        .expect(200);
      expect((saida.body as RegistroDetalhado).valorCobrado).toBe(0);
    });

    it('moto por 30h → 1 diária (R$ 30) + 6h no 2º dia (6 + 5×3 = R$ 21) = R$ 51', async () => {
      const res = await entrada(porteiro, placaMoto, vagas.moto.id).expect(201);
      const reg = res.body as RegistroDetalhado;
      // 1 min a menos: o tempo até a saída completa os 30h sem passar delas
      await voltarEntrada(reg.id, 30 * 60 - 1);
      const saida = await api()
        .post(`/api/registros/${reg.id}/saida`)
        .set(como(porteiro))
        .send({ formaPagamento: 'dinheiro' })
        .expect(200);
      expect((saida.body as RegistroDetalhado).valorCobrado).toBe(51);
    });
  });

  // ------------------------------------------------------------------
  describe('concorrência', () => {
    it('duas entradas simultâneas na mesma vaga: só uma é aceita', async () => {
      const [a, b] = await Promise.all([
        entrada(porteiro, placaCarro, vagas.carro2.id),
        entrada(porteiro, placaCarro2, vagas.carro2.id),
      ]);
      expect([a.status, b.status].sort()).toEqual([201, 409]);

      const abertos = await prisma.registro.count({
        where: { vagaId: vagas.carro2.id, status: 'em_aberto' },
      });
      expect(abertos).toBe(1);
    });
  });

  // ------------------------------------------------------------------
  describe('cancelamento e histórico', () => {
    it('porteiro não cancela → 403; admin cancela sem cobrar e libera a vaga', async () => {
      const abertos = await api()
        .get(`/api/registros?status=em_aberto&vagaId=${vagas.carro2.id}`)
        .set(como(porteiro))
        .expect(200);
      const [reg] = (abertos.body as Pagina<RegistroDetalhado>).itens;
      expect(reg).toBeDefined();

      await api()
        .post(`/api/registros/${reg.id}/cancelar`)
        .set(como(porteiro))
        .expect(403);
      const res = await api()
        .post(`/api/registros/${reg.id}/cancelar`)
        .set(como(admin))
        .expect(200);
      expect(res.body).toMatchObject({ status: 'cancelado' });
      expect(res.body).not.toHaveProperty('valorCobrado');
      expect(await statusDaVaga(vagas.carro2.id)).toBe('livre');
    });

    it('histórico filtra por placa e status, mais recentes primeiro', async () => {
      const res = await api()
        .get(`/api/registros?placa=${placaMoto}&status=finalizado`)
        .set(como(porteiro))
        .expect(200);
      const pagina = res.body as Pagina<RegistroDetalhado>;
      expect(pagina.total).toBe(2);
      expect(pagina.itens.every((r) => r.veiculo.placa === placaMoto)).toBe(
        true,
      );
      const [primeiro, segundo] = pagina.itens;
      expect(primeiro.entrada >= segundo.entrada).toBe(true);
    });

    it('filtro por período e validação de data', async () => {
      const futuro = new Date(Date.now() + 86_400_000).toISOString();
      const res = await api()
        .get(`/api/registros?placa=${placaMoto}&de=${futuro}`)
        .set(como(porteiro))
        .expect(200);
      expect((res.body as Pagina<RegistroDetalhado>).total).toBe(0);

      await api()
        .get('/api/registros?de=ontem')
        .set(como(porteiro))
        .expect(400);
    });

    it('detalhe do registro; id inexistente → 404', async () => {
      const lista = await api()
        .get(`/api/registros?placa=${placaMoto}`)
        .set(como(porteiro));
      const [reg] = (lista.body as Pagina<RegistroDetalhado>).itens;
      await api()
        .get(`/api/registros/${reg.id}`)
        .set(como(porteiro))
        .expect(200);
      await api()
        .get('/api/registros/00000000-0000-4000-8000-000000000000')
        .set(como(porteiro))
        .expect(404);
    });
  });

  // ------------------------------------------------------------------
  describe('caixa', () => {
    // Uma hora para trás e para a frente cobre todas as saídas desta suíte.
    const de = () => new Date(Date.now() - 3_600_000).toISOString();
    const ate = () => new Date(Date.now() + 3_600_000).toISOString();
    const caixa = (params: string) =>
      api().get(`/api/registros/caixa?${params}`).set(como(porteiro));

    it('porteiro vê o caixa; as saídas dele somam R$ 71 (20 + 0 + 51)', async () => {
      const { id: porteiroId } = await prisma.usuario.findUniqueOrThrow({
        where: { email: `${prefixoEmail}-porteiro@teste.com` },
      });
      const res = await caixa(`de=${de()}&ate=${ate()}`).expect(200);
      const resumo = res.body as ResumoCaixa;

      // O banco pode ter movimento de outras suítes: confere só o que é desta.
      expect(resumo.porOperador).toContainEqual({
        usuarioId: porteiroId,
        nome: 'Teste porteiro',
        saidas: 3,
        total: 71,
      });
      expect(resumo.totalRecebido).toBeGreaterThanOrEqual(71);
      expect(resumo.saidasSemCobranca).toBeGreaterThanOrEqual(1);
      expect(resumo.cancelamentos).toBeGreaterThanOrEqual(1);
      expect(resumo.porTipo.map((t) => t.tipo)).toEqual([
        'carro',
        'moto',
        'van',
        'caminhao',
      ]);
      expect(resumo.emAberto.calculadoEm).toEqual(expect.any(String));
    });

    it('período sem saídas → tudo zerado', async () => {
      const amanha = new Date(Date.now() + 86_400_000);
      const depois = new Date(amanha.getTime() + 3_600_000);
      const res = await caixa(
        `de=${amanha.toISOString()}&ate=${depois.toISOString()}`,
      ).expect(200);
      expect(res.body).toMatchObject({
        totalRecebido: 0,
        saidas: 0,
        porOperador: [],
      });
    });

    it('valida o período: sem datas, invertido ou longo demais → 400', async () => {
      await caixa('').expect(400);
      await caixa(`de=${ate()}&ate=${de()}`).expect(400);
      await caixa('de=2020-01-01&ate=2026-01-01').expect(400);
    });

    it('histórico filtra pela data de saída com periodoPor=saida', async () => {
      const res = await api()
        .get(
          `/api/registros?placa=${placaMoto}&periodoPor=saida&de=${de()}&ate=${ate()}`,
        )
        .set(como(porteiro))
        .expect(200);
      expect((res.body as Pagina<RegistroDetalhado>).total).toBe(2);

      await api()
        .get('/api/registros?periodoPor=chegada')
        .set(como(porteiro))
        .expect(400);
    });
  });
});
