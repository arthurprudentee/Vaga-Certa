import { Transform } from 'class-transformer';
import { IsIn, IsISO8601, IsOptional, IsUUID } from 'class-validator';
import { normalizarPlaca } from '../../common/documentos';
import { PaginacaoQuery } from '../../common/paginacao';
import { IsPlaca } from '../../common/validadores';
import type { StatusRegistro } from '../../domain';

const STATUS_REGISTRO: StatusRegistro[] = [
  'em_aberto',
  'finalizado',
  'cancelado',
];
const placa = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? normalizarPlaca(value) : value;

/** POST /api/registros/entrada */
export class EntradaDto {
  /** Placa do veículo já cadastrado (aceita "abc-1d23"). */
  @Transform(placa)
  @IsPlaca()
  placa!: string;

  @IsUUID('4', { message: 'vagaId inválido' })
  vagaId!: string;
}

/** GET /api/registros?status=em_aberto&placa=ABC&vagaId=...&de=2026-01-01&ate=2026-01-31 */
export class FiltroRegistrosQuery extends PaginacaoQuery {
  @IsOptional()
  @IsIn(STATUS_REGISTRO, {
    message: `status deve ser: ${STATUS_REGISTRO.join(', ')}`,
  })
  status?: StatusRegistro;

  /** Parte da placa. */
  @IsOptional()
  @Transform(placa)
  placa?: string;

  @IsOptional()
  @IsUUID('4', { message: 'vagaId inválido' })
  vagaId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'clienteId inválido' })
  clienteId?: string;

  /** Entradas a partir desta data/hora (ISO 8601). */
  @IsOptional()
  @IsISO8601({}, { message: 'de deve ser uma data ISO (ex.: 2026-01-31)' })
  de?: string;

  /** Entradas até esta data/hora (ISO 8601). */
  @IsOptional()
  @IsISO8601({}, { message: 'ate deve ser uma data ISO (ex.: 2026-01-31)' })
  ate?: string;
}
