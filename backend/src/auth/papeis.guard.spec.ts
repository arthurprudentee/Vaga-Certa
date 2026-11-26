import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { PapelUsuario } from '../domain';
import { PapeisGuard } from './papeis.guard';

function contexto(papel?: PapelUsuario): ExecutionContext {
  const usuario = papel
    ? { id: '1', nome: 'X', email: 'x@x.com', papel }
    : undefined;
  return {
    getHandler: () => () => undefined,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => ({ usuario }) }),
  } as unknown as ExecutionContext;
}

describe('PapeisGuard', () => {
  const reflector = new Reflector();
  const guard = new PapeisGuard(reflector);

  function exigir(papeis: PapelUsuario[] | undefined) {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(papeis);
  }

  it('libera rotas sem @Papeis', () => {
    exigir(undefined);
    expect(guard.canActivate(contexto('porteiro'))).toBe(true);
  });

  it('libera quando o papel do usuário está na lista', () => {
    exigir(['administrador']);
    expect(guard.canActivate(contexto('administrador'))).toBe(true);
  });

  it('bloqueia com 403 quando o papel não está na lista', () => {
    exigir(['administrador']);
    expect(() => guard.canActivate(contexto('porteiro'))).toThrow(
      ForbiddenException,
    );
  });

  it('bloqueia quando não há usuário na requisição', () => {
    exigir(['administrador']);
    expect(() => guard.canActivate(contexto())).toThrow(ForbiddenException);
  });
});
