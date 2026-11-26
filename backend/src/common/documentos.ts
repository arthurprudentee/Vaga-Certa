/** Remove tudo que não for dígito. "529.982.247-25" → "52998224725". */
export function apenasDigitos(valor: string): string {
  return valor.replace(/\D/g, '');
}

/** Valida CPF pelos dígitos verificadores. Aceita com ou sem máscara. */
export function cpfValido(valor: string): boolean {
  const cpf = apenasDigitos(valor);
  if (cpf.length !== 11) return false;
  // Sequências repetidas (000..., 111...) passam no cálculo, mas são inválidas.
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  const digitos = cpf.split('').map(Number);
  const calcularDigito = (quantidade: number): number => {
    let soma = 0;
    for (let i = 0; i < quantidade; i++) {
      soma += (digitos[i] ?? 0) * (quantidade + 1 - i);
    }
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };

  return calcularDigito(9) === digitos[9] && calcularDigito(10) === digitos[10];
}

/** Normaliza placa: maiúsculas, sem hífen nem espaços. "abc-1d23" → "ABC1D23". */
export function normalizarPlaca(valor: string): string {
  return valor.replace(/[\s-]/g, '').toUpperCase();
}

/** Placa no padrão antigo (ABC1234) ou Mercosul (ABC1D23), já normalizada. */
export function placaValida(placa: string): boolean {
  return /^[A-Z]{3}\d[A-Z\d]\d{2}$/.test(placa);
}
