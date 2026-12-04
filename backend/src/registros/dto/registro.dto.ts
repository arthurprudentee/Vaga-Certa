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
const CAMPOS_DATA = ['entrada', 'saida'] as const;
type CampoData = (typeof CAMPOS_DATA)[number];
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

  /** A partir desta data/hora (ISO 8601). */
  @IsOptional()
  @IsISO8601({}, { message: 'de deve ser uma data ISO (ex.: 2026-01-31)' })
  de?: string;

  /** Até esta data/hora (ISO 8601). */
  @IsOptional()
  @IsISO8601({}, { message: 'ate deve ser uma data ISO (ex.: 2026-01-31)' })
  ate?: string;

  /** Qual data o período `de`/`ate` filtra: a de entrada (padrão) ou a de saída. */
  @IsOptional()
  @IsIn(CAMPOS_DATA, {
    message: `periodoPor deve ser: ${CAMPOS_DATA.join(', ')}`,
  })
  periodoPor?: CampoData;
}

/** GET /api/registros/caixa?de=2026-12-03T03:00:00Z&ate=2026-12-04T02:59:59Z */
export class CaixaQuery {
  /** Início do período: saídas a partir deste instante (ISO 8601). */
  @IsISO8601({}, { message: 'de deve ser uma data ISO (ex.: 2026-01-31)' })
  de!: string;

  /** Fim do período: saídas até este instante (ISO 8601). */
  @IsISO8601({}, { message: 'ate deve ser uma data ISO (ex.: 2026-01-31)' })
  ate!: string;
}
