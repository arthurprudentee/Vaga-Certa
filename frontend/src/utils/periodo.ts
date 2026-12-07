/**
 * Dias escolhidos no calendário → intervalo ISO do início do primeiro dia ao fim do último,
 * no fuso do navegador. `fim` ausente (escolha em andamento) = só o dia de `inicio`.
 */
export function intervaloDosDias(
  inicio: Date | null | undefined,
  fim?: Date | null,
): { de?: string; ate?: string } {
  if (!inicio) return {}
  const de = new Date(inicio)
  de.setHours(0, 0, 0, 0)
  const ate = new Date(fim ?? inicio)
  ate.setHours(23, 59, 59, 999)
  return { de: de.toISOString(), ate: ate.toISOString() }
}

export type AtalhoPeriodo = 'hoje' | 'ontem' | '7dias' | 'mes' | 'mesPassado'

export const ATALHOS_PERIODO: { valor: AtalhoPeriodo; rotulo: string }[] = [
  { valor: 'hoje', rotulo: 'Hoje' },
  { valor: 'ontem', rotulo: 'Ontem' },
  { valor: '7dias', rotulo: 'Últimos 7 dias' },
  { valor: 'mes', rotulo: 'Este mês' },
  { valor: 'mesPassado', rotulo: 'Mês passado' },
]

/** Dias (inicial e final) de um atalho, contados a partir de `hoje`. */
export function diasDoAtalho(atalho: AtalhoPeriodo, hoje = new Date()): { inicio: Date; fim: Date } {
  const dia = (ano: number, mes: number, d: number) => new Date(ano, mes, d)
  const [a, m, d] = [hoje.getFullYear(), hoje.getMonth(), hoje.getDate()]
  switch (atalho) {
    case 'hoje':
      return { inicio: dia(a, m, d), fim: dia(a, m, d) }
    case 'ontem':
      return { inicio: dia(a, m, d - 1), fim: dia(a, m, d - 1) }
    case '7dias':
      return { inicio: dia(a, m, d - 6), fim: dia(a, m, d) }
    case 'mes':
      return { inicio: dia(a, m, 1), fim: dia(a, m, d) }
    case 'mesPassado':
      return { inicio: dia(a, m - 1, 1), fim: dia(a, m, 0) }
  }
}

/** Qual atalho corresponde exatamente aos dias escolhidos (para destacá-lo), se algum. */
export function atalhoDosDias(inicio: Date | null, fim: Date | null, hoje = new Date()): AtalhoPeriodo | null {
  if (!inicio || !fim) return null
  const mesmoDia = (x: Date, y: Date) => x.toDateString() === y.toDateString()
  const achado = ATALHOS_PERIODO.find(({ valor }) => {
    const p = diasDoAtalho(valor, hoje)
    return mesmoDia(p.inicio, inicio) && mesmoDia(p.fim, fim)
  })
  return achado?.valor ?? null
}

/** Quantidade de dias do período, contando o inicial e o final. */
export function diasNoPeriodo(inicio: Date, fim: Date): number {
  const meiaNoite = (x: Date) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate())
  return Math.round((meiaNoite(fim) - meiaNoite(inicio)) / 86_400_000) + 1
}
