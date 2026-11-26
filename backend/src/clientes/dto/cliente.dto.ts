import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { apenasDigitos } from '../../common/documentos';
import { IsCpf } from '../../common/validadores';

const digitos = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? apenasDigitos(value) : value;
const semEspacos = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const emailNormalizado = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

const MSG_TELEFONE = 'telefone deve ter DDD + número (10 ou 11 dígitos)';

export class CriarClienteDto {
  @Transform(semEspacos)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nome!: string;

  /** Aceita com ou sem máscara; é gravado só com dígitos. */
  @Transform(digitos)
  @IsCpf()
  cpf!: string;

  @Transform(digitos)
  @Matches(/^\d{10,11}$/, { message: MSG_TELEFONE })
  telefone!: string;

  @IsOptional()
  @Transform(emailNormalizado)
  @IsEmail({}, { message: 'email inválido' })
  email?: string;
}

export class AtualizarClienteDto {
  @IsOptional()
  @Transform(semEspacos)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nome?: string;

  @IsOptional()
  @Transform(digitos)
  @IsCpf()
  cpf?: string;

  @IsOptional()
  @Transform(digitos)
  @Matches(/^\d{10,11}$/, { message: MSG_TELEFONE })
  telefone?: string;

  /** Envie `null` para apagar o email. */
  @ValidateIf((_, valor) => valor !== null && valor !== undefined)
  @Transform(emailNormalizado)
  @IsEmail({}, { message: 'email inválido' })
  email?: string | null;
}
