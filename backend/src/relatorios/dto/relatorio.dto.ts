import { IsISO8601, IsOptional, ValidateBy } from 'class-validator';
import { FUSO_PADRAO, fusoValido } from '../periodo';

/** GET /api/relatorios/*?de=2026-12-01T03:00:00Z&ate=2026-12-10T02:59:59Z&fuso=America/Sao_Paulo */
export class RelatorioQuery {
  /** Início do período (ISO 8601). */
  @IsISO8601({}, { message: 'de deve ser uma data ISO (ex.: 2026-01-31)' })
  de!: string;

  /** Fim do período (ISO 8601). */
  @IsISO8601({}, { message: 'ate deve ser uma data ISO (ex.: 2026-01-31)' })
  ate!: string;

  /** Fuso (IANA) usado para separar os dias e as horas. Padrão: America/Sao_Paulo. */
  @IsOptional()
  @ValidateBy({
    name: 'isFuso',
    validator: {
      validate: (v: unknown) => typeof v === 'string' && fusoValido(v),
      defaultMessage: () => 'fuso inválido (ex.: America/Sao_Paulo)',
    },
  })
  fuso: string = FUSO_PADRAO;
}
