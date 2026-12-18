import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { FORMAS_PAGAMENTO } from '../../caixas/totais-turno';
import { PaginacaoQuery } from '../../common/paginacao';
import type { FormaPagamento, SituacaoContrato } from '../../domain';

const MSG_DINHEIRO =
  'valorMensal deve ser um valor em reais com até 2 casas decimais';
const textoOpcional = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

/** POST /api/mensalistas */
export class CriarContratoDto {
  @IsUUID('4', { message: 'clienteId inválido' })
  clienteId!: string;

  /** Veículos do cliente cobertos pelo contrato. */
  @IsArray()
  @ArrayMinSize(1, { message: 'Escolha ao menos um veículo' })
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsUUID('4', { each: true, message: 'veiculoIds inválido' })
  veiculoIds!: string[];

  @IsNumber({ maxDecimalPlaces: 2 }, { message: MSG_DINHEIRO })
  @Min(0.01)
  @Max(100000)
  valorMensal!: number;

  /** Dias de tolerância depois do vencimento (padrão 5). */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(60)
  carenciaDias?: number;

  /** Início da cobertura; os vencimentos caem todo mês neste mesmo dia. */
  @IsISO8601({}, { message: 'inicio deve ser uma data ISO (ex.: 2026-01-31)' })
  inicio!: string;

  @IsOptional()
  @Transform(textoOpcional)
  @IsString()
  @MaxLength(500)
  observacoes?: string;
}

/** PATCH /api/mensalistas/:id — o início não muda (é a âncora dos pagamentos). */
export class AtualizarContratoDto {
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'Escolha ao menos um veículo' })
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsUUID('4', { each: true, message: 'veiculoIds inválido' })
  veiculoIds?: string[];

  /** Vale para os próximos pagamentos; os já feitos não mudam. */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 }, { message: MSG_DINHEIRO })
  @Min(0.01)
  @Max(100000)
  valorMensal?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(60)
  carenciaDias?: number;

  /** Envie `null` (ou texto vazio) para apagar. */
  @Transform(textoOpcional)
  @ValidateIf((_, valor) => valor !== null && valor !== undefined)
  @IsString()
  @MaxLength(500)
  observacoes?: string | null;
}

/** POST /api/mensalistas/:id/mensalidades */
export class PagarMensalidadeDto {
  /** Quantos meses pagar de uma vez (a partir do vencimento atual). */
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  meses!: number;

  @IsIn(FORMAS_PAGAMENTO, {
    message: `formaPagamento deve ser: ${FORMAS_PAGAMENTO.join(', ')}`,
  })
  formaPagamento!: FormaPagamento;
}

export const SITUACOES_CONTRATO: SituacaoContrato[] = [
  'em_dia',
  'carencia',
  'atrasado',
  'encerrado',
];

/** GET /api/mensalistas?situacao=atrasado&busca=maria */
export class FiltroMensalistasQuery extends PaginacaoQuery {
  /** Sem situação: só os contratos ativos (não encerrados). */
  @IsOptional()
  @IsIn(SITUACOES_CONTRATO, {
    message: `situacao deve ser: ${SITUACOES_CONTRATO.join(', ')}`,
  })
  situacao?: SituacaoContrato;
}
