import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import type { PapelUsuario } from '../../domain';

const PAPEIS: PapelUsuario[] = ['administrador', 'porteiro'];
const paraMinusculo = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;
const semEspacos = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CriarUsuarioDto {
  @Transform(semEspacos)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nome!: string;

  @Transform(paraMinusculo)
  @IsEmail({}, { message: 'email inválido' })
  email!: string;

  @IsString()
  @MinLength(8, { message: 'senha deve ter pelo menos 8 caracteres' })
  @MaxLength(72, { message: 'senha deve ter no máximo 72 caracteres' }) // limite do bcrypt
  senha!: string;

  @IsIn(PAPEIS, { message: `papel deve ser: ${PAPEIS.join(', ')}` })
  papel!: PapelUsuario;
}

export class AtualizarUsuarioDto {
  @IsOptional()
  @Transform(semEspacos)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nome?: string;

  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'senha deve ter pelo menos 8 caracteres' })
  @MaxLength(72, { message: 'senha deve ter no máximo 72 caracteres' })
  senha?: string;

  @IsOptional()
  @IsIn(PAPEIS, { message: `papel deve ser: ${PAPEIS.join(', ')}` })
  papel?: PapelUsuario;

  @IsOptional()
  @IsBoolean()
  ativo?: boolean;
}
