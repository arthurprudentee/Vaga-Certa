// Formatação de valores para exibição (padrão brasileiro).

const moeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

/** 20 → "R$ 20,00" */
export function formatarMoeda(valor: number): string {
  // Intl usa espaço não separável depois do "R$"; troca por espaço comum.
  return moeda.format(valor).replace(/ /g, ' ')
}

/** "52998224725" → "529.982.247-25" (devolve como veio se não tiver 11 dígitos) */
export function formatarCpf(cpf: string): string {
  const d = cpf.replace(/\D/g, '')
  if (d.length !== 11) return cpf
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`
}

/** "11988887777" → "(11) 98888-7777"; "1133334444" → "(11) 3333-4444" */
export function formatarTelefone(telefone: string): string {
  const d = telefone.replace(/\D/g, '')
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return telefone
}

/** "ABC1234" → "ABC-1234" (padrão antigo); Mercosul fica igual: "ABC1D23" */
export function formatarPlaca(placa: string): string {
  return /^[A-Z]{3}\d{4}$/.test(placa) ? `${placa.slice(0, 3)}-${placa.slice(3)}` : placa
}

/** 150 → "2h 30min"; 45 → "45min"; 1530 → "1d 1h 30min" */
export function formatarDuracao(minutos: number): string {
  const total = Math.max(0, Math.floor(minutos))
  const dias = Math.floor(total / 1440)
  const horas = Math.floor((total % 1440) / 60)
  const mins = total % 60
  const partes: string[] = []
  if (dias) partes.push(`${dias}d`)
  if (horas) partes.push(`${horas}h`)
  if (mins || partes.length === 0) partes.push(`${mins}min`)
  return partes.join(' ')
}

/** Cronômetro: 8_109_000 ms → "02:15:09"; acima de 24h → "1d 02:15:09" */
export function formatarCronometro(milissegundos: number): string {
  const total = Math.max(0, Math.floor(milissegundos / 1000))
  const dias = Math.floor(total / 86_400)
  const dois = (n: number) => String(n).padStart(2, '0')
  const relogio = `${dois(Math.floor((total % 86_400) / 3600))}:${dois(Math.floor((total % 3600) / 60))}:${dois(total % 60)}`
  return dias ? `${dias}d ${relogio}` : relogio
}

/** ISO → "26/11/2026 14:05" no fuso do navegador */
export function formatarDataHora(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export const NOMES_PAPEL = {
  administrador: 'Administrador',
  porteiro: 'Porteiro',
} as const

// ---------- Máscaras progressivas (formatam enquanto o usuário digita) ----------

/** "5299822" → "529.982.2" — aceita texto parcial; limita a 11 dígitos. */
export function mascararCpf(valor: string): string {
  const d = valor.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 3) return d
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`
}

/** "11988887777" → "(11) 98888-7777"; parcial: "1198" → "(11) 98" — limita a 11 dígitos. */
export function mascararTelefone(valor: string): string {
  const d = valor.replace(/\D/g, '').slice(0, 11)
  if (d.length === 0) return ''
  if (d.length <= 2) return `(${d}`
  const resto = d.slice(2)
  // Fixo (10 dígitos): 4+4; celular (11): 5+4.
  const corte = d.length === 11 ? 5 : 4
  if (resto.length <= corte) return `(${d.slice(0, 2)}) ${resto}`
  return `(${d.slice(0, 2)}) ${resto.slice(0, corte)}-${resto.slice(corte)}`
}
