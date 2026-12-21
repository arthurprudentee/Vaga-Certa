import { Body, Controller, Get, HttpCode, Ip, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { AuthService, RespostaLogin } from './auth.service';
import type { UsuarioAutenticado } from './auth.types';
import { Publica, UsuarioAtual } from './decorators';
import { LoginDto } from './dto/login.dto';
import {
  LimiteLoginService,
  MuitasTentativasException,
} from './limite-login.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly limite: LimiteLoginService,
  ) {}

  /** POST /api/auth/login — troca email + senha por um token JWT (429 se errar demais). */
  @Publica()
  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Ip() ip: string,
    @Res({ passthrough: true }) resposta: Response,
  ): Promise<RespostaLogin> {
    try {
      return await this.limite.executar(dto.email, ip, () =>
        this.auth.login(dto.email, dto.senha),
      );
    } catch (erro) {
      if (erro instanceof MuitasTentativasException) {
        resposta.setHeader('Retry-After', erro.segundos);
      }
      throw erro;
    }
  }

  /** GET /api/auth/me — dados do usuário dono do token. */
  @Get('me')
  me(@UsuarioAtual() usuario: UsuarioAutenticado): UsuarioAutenticado {
    return usuario;
  }
}
