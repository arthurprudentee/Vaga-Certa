// Exportação de tabelas para CSV no formato que o Excel em português abre direto:
// separador ";", vírgula decimal e BOM UTF-8 (para os acentos aparecerem certos).

export type ValorCsv = string | number | null | undefined

export interface TabelaCsv {
  colunas: string[]
  linhas: ValorCsv[][]
}

function celula(valor: ValorCsv): string {
  if (valor === null || valor === undefined) return ''
  const texto = typeof valor === 'number' ? String(valor).replace('.', ',') : valor
  return /[";\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto
}

export function gerarCsv({ colunas, linhas }: TabelaCsv): string {
  return [colunas, ...linhas].map((linha) => linha.map(celula).join(';')).join('\r\n')
}

/** Baixa o CSV no navegador. */
export function baixarCsv(nomeArquivo: string, tabela: TabelaCsv): void {
  const blob = new Blob(['﻿', gerarCsv(tabela)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nomeArquivo.endsWith('.csv') ? nomeArquivo : `${nomeArquivo}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
