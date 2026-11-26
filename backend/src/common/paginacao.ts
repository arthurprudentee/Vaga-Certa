import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import type { Pagina } from '../domain';

/** Parâmetros de query comuns: ?pagina=1&porPagina=20&busca=texto */
export class PaginacaoQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pagina = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  porPagina = 20;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(100)
  busca?: string;
}

export function paginar<T>(
  itens: T[],
  total: number,
  query: PaginacaoQuery,
): Pagina<T> {
  return { itens, total, pagina: query.pagina, porPagina: query.porPagina };
}

/** skip/take do Prisma a partir da query. */
export function intervalo(query: PaginacaoQuery): {
  skip: number;
  take: number;
} {
  return { skip: (query.pagina - 1) * query.porPagina, take: query.porPagina };
}
