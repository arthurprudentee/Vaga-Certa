import { IsIn, IsInt, IsNumber, Max, Min } from 'class-validator';
import type { TipoVeiculo } from '../../domain';
import { TIPOS_VEICULO } from '../../vagas/dto/vaga.dto';

const DINHEIRO = { maxDecimalPlaces: 2 } as const;
const MSG_DINHEIRO = 'deve ser um valor em reais com até 2 casas decimais';

/** PUT /api/precos/:tipo — todos os campos são obrigatórios. */
export class AtualizarPrecoDto {
  @IsNumber(DINHEIRO, { message: `primeiraHora ${MSG_DINHEIRO}` })
  @Min(0)
  @Max(10000)
  primeiraHora!: number;

  @IsNumber(DINHEIRO, { message: `horaAdicional ${MSG_DINHEIRO}` })
  @Min(0)
  @Max(10000)
  horaAdicional!: number;

  @IsNumber(DINHEIRO, { message: `diariaMaxima ${MSG_DINHEIRO}` })
  @Min(0)
  @Max(100000)
  diariaMaxima!: number;

  @IsInt()
  @Min(0)
  @Max(240)
  toleranciaMinutos!: number;
}

export class TipoParam {
  @IsIn(TIPOS_VEICULO, {
    message: `tipo deve ser: ${TIPOS_VEICULO.join(', ')}`,
  })
  tipo!: TipoVeiculo;
}
