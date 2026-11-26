import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { AuthService, RespostaLogin } from './auth.service';
import type { UsuarioAutenticado } from './auth.types';
import { Publica, UsuarioAtual } from './decorators';
import { LoginDto } from './dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** POST /api/auth/login — troca email + senha por um token JWT. */
  @Publica()
  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto): Promise<RespostaLogin> {
    return this.auth.login(dto.email, dto.senha);
  }

  /** GET /api/auth/me — dados do usuário dono do token. */
  @Get('me')
  me(@UsuarioAtual() usuario: UsuarioAutenticado): UsuarioAutenticado {
    return usuario;
  }
}
