import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import type { TipoCelulaMapa } from '../../domain';

export const TIPOS_CELULA: TipoCelulaMapa[] = [
  'vaga',
  'corredor',
  'entrada',
  'saida',
];
/** Tamanho máximo da grade em cada direção. */
export const MAXIMO_LADO = 40;

export class CelulaMapaDto {
  @IsInt({ message: 'linha deve ser um número inteiro' })
  @Min(0)
  linha!: number;

  @IsInt({ message: 'coluna deve ser um número inteiro' })
  @Min(0)
  coluna!: number;

  @IsIn(TIPOS_CELULA, {
    message: `tipo deve ser: ${TIPOS_CELULA.join(', ')}`,
  })
  tipo!: TipoCelulaMapa;

  @IsOptional()
  @IsUUID('4', { message: 'vagaId inválido' })
  vagaId?: string;
}

/** PUT /api/mapa */
export class SalvarMapaDto {
  @IsInt()
  @Min(1, { message: 'linhas deve ser pelo menos 1' })
  @Max(MAXIMO_LADO, { message: `linhas deve ser no máximo ${MAXIMO_LADO}` })
  linhas!: number;

  @IsInt()
  @Min(1, { message: 'colunas deve ser pelo menos 1' })
  @Max(MAXIMO_LADO, { message: `colunas deve ser no máximo ${MAXIMO_LADO}` })
  colunas!: number;

  @IsArray()
  @ArrayMaxSize(MAXIMO_LADO * MAXIMO_LADO)
  @ValidateNested({ each: true })
  @Type(() => CelulaMapaDto)
  celulas!: CelulaMapaDto[];
}
