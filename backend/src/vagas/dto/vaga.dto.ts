import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import type { StatusVaga, TipoVeiculo } from '../../domain';

export const TIPOS_VEICULO: TipoVeiculo[] = [
  'carro',
  'moto',
  'van',
  'caminhao',
];
export const STATUS_VAGA: StatusVaga[] = ['livre', 'ocupada', 'manutencao'];
/** Status que podem ser definidos manualmente ("ocupada" só via entrada/saída). */
const STATUS_EDITAVEIS: StatusVaga[] = ['livre', 'manutencao'];

const normalizarNumero = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;
const semEspacos = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const MSG_NUMERO =
  'numero deve ter de 1 a 10 caracteres: letras, dígitos ou hífen';
const MSG_TIPO = `tipo deve ser: ${TIPOS_VEICULO.join(', ')}`;
const MSG_STATUS = `status deve ser: ${STATUS_EDITAVEIS.join(', ')} (ocupada é definido pela entrada de veículo)`;

export class CriarVagaDto {
  @Transform(normalizarNumero)
  @IsString()
  @Matches(/^[A-Z0-9-]{1,10}$/, { message: MSG_NUMERO })
  numero!: string;

  @IsIn(TIPOS_VEICULO, { message: MSG_TIPO })
  tipo!: TipoVeiculo;

  @IsOptional()
  @IsIn(STATUS_EDITAVEIS, { message: MSG_STATUS })
  status?: StatusVaga;

  @IsOptional()
  @Transform(semEspacos)
  @IsString()
  @MaxLength(500)
  observacoes?: string;
}

export class AtualizarVagaDto {
  @IsOptional()
  @Transform(normalizarNumero)
  @IsString()
  @Matches(/^[A-Z0-9-]{1,10}$/, { message: MSG_NUMERO })
  numero?: string;

  @IsOptional()
  @IsIn(TIPOS_VEICULO, { message: MSG_TIPO })
  tipo?: TipoVeiculo;

  @IsOptional()
  @IsIn(STATUS_EDITAVEIS, { message: MSG_STATUS })
  status?: StatusVaga;

  /** Envie `null` para apagar as observações. */
  @ValidateIf((_, valor) => valor !== null && valor !== undefined)
  @Transform(semEspacos)
  @IsString()
  @MaxLength(500)
  observacoes?: string | null;
}

export class FiltroVagasQuery {
  @IsOptional()
  @IsIn(STATUS_VAGA, { message: `status deve ser: ${STATUS_VAGA.join(', ')}` })
  status?: StatusVaga;

  @IsOptional()
  @IsIn(TIPOS_VEICULO, { message: MSG_TIPO })
  tipo?: TipoVeiculo;
}
