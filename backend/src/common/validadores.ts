import { ValidateBy, ValidationOptions } from 'class-validator';
import { cpfValido, placaValida } from './documentos';

/** Valida CPF (dígitos verificadores). Use depois de um @Transform que remova a máscara. */
export function IsCpf(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isCpf',
      validator: {
        validate: (valor: unknown) =>
          typeof valor === 'string' && cpfValido(valor),
        defaultMessage: () => 'cpf inválido',
      },
    },
    options,
  );
}

/** Valida placa antiga (ABC1234) ou Mercosul (ABC1D23), já normalizada. */
export function IsPlaca(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isPlaca',
      validator: {
        validate: (valor: unknown) =>
          typeof valor === 'string' && placaValida(valor),
        defaultMessage: () =>
          'placa inválida (use o padrão ABC1234 ou Mercosul ABC1D23)',
      },
    },
    options,
  );
}
