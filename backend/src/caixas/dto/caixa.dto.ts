import { Transform } from 'class-transformer';
import {
  IsIn,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginacaoQuery } from '../../common/paginacao';

const DINHEIRO = { maxDecimalPlaces: 2 } as const;
const MSG_DINHEIRO = 'deve ser um valor em reais com até 2 casas decimais';

/** POST /api/caixas/abrir */
export class AbrirCaixaDto {
  /** Dinheiro deixado na gaveta para troco (pode ser 0). */
  @IsNumber(DINHEIRO, { message: `fundoTroco ${MSG_DINHEIRO}` })
  @Min(0)
  @Max(100000)
  fundoTroco!: number;
}

/** POST /api/caixas/:id/fechar */
export class FecharCaixaDto {
  /** Dinheiro contado na gaveta, incluindo o fundo de troco. */
  @IsNumber(DINHEIRO, { message: `dinheiroContado ${MSG_DINHEIRO}` })
  @Min(0)
  @Max(1000000)
  dinheiroContado!: number;

  /** Explicação de sobra ou falta, por exemplo. */
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() || undefined : value,
  )
  @IsString()
  @MaxLength(500)
  observacoes?: string;
}

const SITUACOES = ['aberto', 'fechado'] as const;
export type SituacaoCaixa = (typeof SITUACOES)[number];

/** GET /api/caixas?situacao=fechado&usuarioId=...&de=...&ate=... */
export class FiltroCaixasQuery extends PaginacaoQuery {
  @IsOptional()
  @IsIn(SITUACOES, { message: `situacao deve ser: ${SITUACOES.join(', ')}` })
  situacao?: SituacaoCaixa;

  /** Só administradores: o porteiro sempre vê apenas os próprios caixas. */
  @IsOptional()
  @IsUUID('4', { message: 'usuarioId inválido' })
  usuarioId?: string;

  /** Caixas abertos a partir deste instante (ISO 8601). */
  @IsOptional()
  @IsISO8601({}, { message: 'de deve ser uma data ISO (ex.: 2026-01-31)' })
  de?: string;

  /** Caixas abertos até este instante (ISO 8601). */
  @IsOptional()
  @IsISO8601({}, { message: 'ate deve ser uma data ISO (ex.: 2026-01-31)' })
  ate?: string;
}
