// Validações iguais às do backend (backend/src/common/documentos.ts),
// para avisar o usuário antes de enviar.

export function apenasDigitos(valor: string): string {
  return valor.replace(/\D/g, '')
}

export function cpfValido(valor: string): boolean {
  const cpf = apenasDigitos(valor)
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false
  const d = cpf.split('').map(Number)
  const digito = (n: number) => {
    let soma = 0
    for (let i = 0; i < n; i++) soma += (d[i] ?? 0) * (n + 1 - i)
    const resto = (soma * 10) % 11
    return resto === 10 ? 0 : resto
  }
  return digito(9) === d[9] && digito(10) === d[10]
}

/** "abc-1d23" → "ABC1D23" */
export function normalizarPlaca(valor: string): string {
  return valor.replace(/[\s-]/g, '').toUpperCase()
}

/** Antiga (ABC1234) ou Mercosul (ABC1D23), já normalizada. */
export function placaValida(placa: string): boolean {
  return /^[A-Z]{3}\d[A-Z\d]\d{2}$/.test(placa)
}
