import { Logger, UnauthorizedException } from '@nestjs/common';
import {
  LimiteLoginService,
  MuitasTentativasException,
} from './limite-login.service';
import { LIMITE_POR_EMAIL, LIMITE_POR_IP } from './limite-tentativas';

const errado = () => Promise.reject(new UnauthorizedException());
const certo = () => Promise.resolve('ok');

describe('LimiteLoginService', () => {
  let limite: LimiteLoginService;

  async function errar(vezes: number, email = 'a@x.com', ip = '1.1.1.1') {
    for (let i = 0; i < vezes; i++) {
      await expect(limite.executar(email, ip, errado)).rejects.toThrow(
        UnauthorizedException,
      );
    }
  }

  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    limite = new LimiteLoginService();
  });

  afterEach(() => jest.restoreAllMocks());

  it('depois do limite recusa até a senha certa, sem conferi-la', async () => {
    await errar(LIMITE_POR_EMAIL);
    const login = jest.fn(certo);
    await expect(limite.executar('A@x.com', '1.1.1.1', login)).rejects.toThrow(
      MuitasTentativasException,
    );
    expect(login).not.toHaveBeenCalled();
  });

  it('não tranca o dono da conta, que entra de outro IP', async () => {
    await errar(LIMITE_POR_EMAIL);
    await expect(limite.executar('a@x.com', '2.2.2.2', certo)).resolves.toBe(
      'ok',
    );
  });

  it('login certo zera as falhas do email', async () => {
    await errar(LIMITE_POR_EMAIL - 1);
    await limite.executar('a@x.com', '1.1.1.1', certo);
    await errar(LIMITE_POR_EMAIL - 1);
    await expect(limite.executar('a@x.com', '1.1.1.1', certo)).resolves.toBe(
      'ok',
    );
  });

  it('bloqueia o IP que testa muitos emails, mesmo com um login certo no meio', async () => {
    for (let i = 0; i < LIMITE_POR_IP; i++) {
      if (i === 10) await limite.executar('meu@x.com', '1.1.1.1', certo);
      await errar(1, `u${i}@x.com`);
    }
    await expect(
      limite.executar('novo@x.com', '1.1.1.1', certo),
    ).rejects.toThrow(MuitasTentativasException);
  });

  it('erro do servidor não conta como senha errada', async () => {
    const quebrado = () => Promise.reject(new Error('banco fora do ar'));
    for (let i = 0; i < LIMITE_POR_EMAIL + 1; i++) {
      await expect(
        limite.executar('a@x.com', '1.1.1.1', quebrado),
      ).rejects.toThrow('banco fora do ar');
    }
  });

  it('tentativas simultâneas não furam o limite', async () => {
    const login = jest.fn(errado);
    await Promise.allSettled(
      Array.from({ length: 50 }, () =>
        limite.executar('a@x.com', '1.1.1.1', login),
      ),
    );
    expect(login).toHaveBeenCalledTimes(LIMITE_POR_EMAIL);
  });
});
