import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hashSync } from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import type { JwtPayload, UsuarioAutenticado } from './auth.types';

export interface RespostaLogin {
  accessToken: string;
  usuario: UsuarioAutenticado;
}

// Hash de uma senha qualquer, usado quando o email não existe:
// assim o tempo de resposta é o mesmo e não dá para descobrir quais emails estão cadastrados.
const HASH_FICTICIO = hashSync('senha-ficticia-para-tempo-constante', 10);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string, senha: string): Promise<RespostaLogin> {
    const usuario = await this.prisma.usuario.findUnique({
      where: { email: email.toLowerCase() },
    });

    const senhaConfere = await compare(
      senha,
      usuario?.senhaHash ?? HASH_FICTICIO,
    );
    // Mesma mensagem para email errado, senha errada ou usuário desativado.
    if (!usuario || !senhaConfere || !usuario.ativo) {
      throw new UnauthorizedException('Email ou senha inválidos');
    }

    const payload: JwtPayload = { sub: usuario.id, papel: usuario.papel };
    return {
      accessToken: await this.jwt.signAsync(payload),
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        papel: usuario.papel,
      },
    };
  }
}
