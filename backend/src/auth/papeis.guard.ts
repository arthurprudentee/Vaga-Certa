import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { PapelUsuario } from '../domain';
import { PAPEIS } from './decorators';

/** Guard global: aplica as restrições de @Papeis(...). Roda depois do AuthGuard. */
@Injectable()
export class PapeisGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const papeis = this.reflector.getAllAndOverride<PapelUsuario[] | undefined>(
      PAPEIS,
      [context.getHandler(), context.getClass()],
    );
    if (!papeis || papeis.length === 0) return true;

    const { usuario } = context.switchToHttp().getRequest<Request>();
    if (!usuario || !papeis.includes(usuario.papel)) {
      throw new ForbiddenException('Sem permissão para esta ação');
    }
    return true;
  }
}
