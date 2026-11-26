import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { normalizarPlaca } from '../../common/documentos';
import { PaginacaoQuery } from '../../common/paginacao';
import { IsPlaca } from '../../common/validadores';
import type { TipoVeiculo } from '../../domain';
import { TIPOS_VEICULO } from '../../vagas/dto/vaga.dto';

const placa = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? normalizarPlaca(value) : value;
const semEspacos = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const opcionalNulavel = (_: unknown, valor: unknown) =>
  valor !== null && valor !== undefined;

const MSG_TIPO = `tipo deve ser: ${TIPOS_VEICULO.join(', ')}`;

export class CriarVeiculoDto {
  /** Aceita "abc-1d23"; é gravada como "ABC1D23". */
  @Transform(placa)
  @IsPlaca()
  placa!: string;

  @IsIn(TIPOS_VEICULO, { message: MSG_TIPO })
  tipo!: TipoVeiculo;

  @IsUUID('4', { message: 'clienteId inválido' })
  clienteId!: string;

  @IsOptional()
  @Transform(semEspacos)
  @IsString()
  @MaxLength(60)
  modelo?: string;

  @IsOptional()
  @Transform(semEspacos)
  @IsString()
  @MaxLength(30)
  cor?: string;
}

export class AtualizarVeiculoDto {
  @IsOptional()
  @Transform(placa)
  @IsPlaca()
  placa?: string;

  @IsOptional()
  @IsIn(TIPOS_VEICULO, { message: MSG_TIPO })
  tipo?: TipoVeiculo;

  /** Transfere o veículo para outro cliente. */
  @IsOptional()
  @IsUUID('4', { message: 'clienteId inválido' })
  clienteId?: string;

  /** Envie `null` para apagar. */
  @ValidateIf(opcionalNulavel)
  @Transform(semEspacos)
  @IsString()
  @MaxLength(60)
  modelo?: string | null;

  /** Envie `null` para apagar. */
  @ValidateIf(opcionalNulavel)
  @Transform(semEspacos)
  @IsString()
  @MaxLength(30)
  cor?: string | null;
}

/** ?busca=ABC (placa ou modelo) &clienteId=... &pagina=1&porPagina=20 */
export class FiltroVeiculosQuery extends PaginacaoQuery {
  @IsOptional()
  @IsUUID('4', { message: 'clienteId inválido' })
  clienteId?: string;
}
