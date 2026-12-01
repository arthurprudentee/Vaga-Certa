import { ConfigService } from '@nestjs/config';
import { compare } from 'bcryptjs';
import type { Env } from '../config/env.validation';
import type { PrismaService } from '../prisma/prisma.service';
import { PrimeiroAdminService } from './primeiro-admin.service';

function montar(env: Partial<Env>, usuariosExistentes: number) {
  const prisma = {
    usuario: {
      count: jest.fn().mockResolvedValue(usuariosExistentes),
      create: jest.fn().mockResolvedValue({}),
    },
  };
  const config = new ConfigService(env);
  const servico = new PrimeiroAdminService(
    prisma as unknown as PrismaService,
    config as ConfigService<Env, true>,
  );
  return { servico, prisma };
}

describe('PrimeiroAdminService', () => {
  const credenciais = {
    ADMIN_EMAIL: 'admin@x.com',
    ADMIN_SENHA: 'senha-forte-1',
  };

  it('cria o administrador quando não há nenhum usuário', async () => {
    const { servico, prisma } = montar(credenciais, 0);
    await servico.onApplicationBootstrap();

    expect(prisma.usuario.create).toHaveBeenCalledTimes(1);
    const [{ data }] = prisma.usuario.create.mock.calls[0] as [
      { data: { email: string; papel: string; senhaHash: string } },
    ];
    expect(data).toMatchObject({
      email: 'admin@x.com',
      papel: 'administrador',
    });
    await expect(compare('senha-forte-1', data.senhaHash)).resolves.toBe(true);
  });

  it('não faz nada se já existe algum usuário', async () => {
    const { servico, prisma } = montar(credenciais, 3);
    await servico.onApplicationBootstrap();
    expect(prisma.usuario.create).not.toHaveBeenCalled();
  });

  it('não faz nada sem as variáveis', async () => {
    const { servico, prisma } = montar({}, 0);
    await servico.onApplicationBootstrap();
    expect(prisma.usuario.count).not.toHaveBeenCalled();
    expect(prisma.usuario.create).not.toHaveBeenCalled();
  });
});
