import type { PapelUsuario } from '../domain';

/** Conteúdo gravado dentro do token JWT. */
export interface JwtPayload {
  sub: string; // id do usuário
  papel: PapelUsuario;
}

/** Usuário autenticado, disponível em `request.usuario` após o AuthGuard. */
export interface UsuarioAutenticado {
  id: string;
  nome: string;
  email: string;
  papel: PapelUsuario;
}

declare module 'express' {
  interface Request {
    usuario?: UsuarioAutenticado;
  }
}
