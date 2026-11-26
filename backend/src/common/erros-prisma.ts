import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';

export interface MensagensErro {
  /** P2002 — valor duplicado em campo único → 409. */
  duplicado?: string;
  /** P2025 — registro não encontrado (update/delete) → 404. */
  naoEncontrado?: string;
  /** P2003 ao excluir — o registro ainda é usado por outros → 409. */
  emUso?: string;
  /** P2003 ao criar/editar — aponta para um registro que não existe → 400. */
  referenciaInvalida?: string;
}

/**
 * Converte erros conhecidos do Prisma em respostas HTTP adequadas.
 * Uso: `catch (e) { throw traduzirErroPrisma(e, { duplicado: '...' }) }`
 */
export function traduzirErroPrisma(
  error: unknown,
  mensagens: MensagensErro,
): unknown {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return error;

  switch (error.code) {
    case 'P2002':
      return new ConflictException(mensagens.duplicado ?? 'Registro duplicado');
    case 'P2025':
      return new NotFoundException(
        mensagens.naoEncontrado ?? 'Registro não encontrado',
      );
    case 'P2003':
      return mensagens.emUso
        ? new ConflictException(mensagens.emUso)
        : new BadRequestException(
            mensagens.referenciaInvalida ?? 'Registro relacionado inválido',
          );
    default:
      return error;
  }
}
