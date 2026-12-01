import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { hash } from 'bcryptjs';
import type { Env } from '../config/env.validation';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Num banco novo (ex.: primeira subida em produção) não existe nenhum usuário,
 * então ninguém consegue entrar. Se ADMIN_EMAIL e ADMIN_SENHA estiverem definidos,
 * cria o primeiro administrador — apenas quando a tabela de usuários está vazia.
 * Depois disso as variáveis são ignoradas (trocar a senha não altera o usuário existente).
 */
@Injectable()
export class PrimeiroAdminService implements OnApplicationBootstrap {
  private readonly logger = new Logger(PrimeiroAdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const email = this.config.get('ADMIN_EMAIL', { infer: true });
    const senha = this.config.get('ADMIN_SENHA', { infer: true });
    if (!email || !senha) return;

    if ((await this.prisma.usuario.count()) > 0) return;

    await this.prisma.usuario.create({
      data: {
        nome: 'Administrador',
        email,
        senhaHash: await hash(senha, 10),
        papel: 'administrador',
      },
    });
    this.logger.log(`Primeiro administrador criado: ${email}`);
  }
}
