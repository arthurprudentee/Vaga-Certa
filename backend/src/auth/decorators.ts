import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { Request } from 'express';
import type { PapelUsuario } from '../domain';
import type { UsuarioAutenticado } from './auth.types';

export const ROTA_PUBLICA = 'rotaPublica';
export const PAPEIS = 'papeis';

/** Libera a rota sem token (por padrão, todas as rotas exigem login). */
export const Publica = () => SetMetadata(ROTA_PUBLICA, true);

/** Restringe a rota aos papéis informados. Ex.: `@Papeis('administrador')`. */
export const Papeis = (...papeis: PapelUsuario[]) =>
  SetMetadata(PAPEIS, papeis);

/** Injeta o usuário logado no parâmetro do controller. */
export const UsuarioAtual = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): UsuarioAutenticado => {
    const request = ctx.switchToHttp().getRequest<Request>();
    if (!request.usuario) {
      throw new Error('UsuarioAtual usado em rota sem autenticação');
    }
    return request.usuario;
  },
);
