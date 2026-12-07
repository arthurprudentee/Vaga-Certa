// Regras do mapa do estacionamento (grade de quadros), sem Vue: usadas pelo editor
// do Painel de vagas (botão "Configurar mapa") e pela visão Mapa do painel. Todas devolvem listas novas (não alteram a recebida).

import type { CelulaMapa, MapaEstacionamento, TipoCelulaMapa, Vaga } from '../types'

export const MAXIMO_LADO = 40

/** O que um clique no editor faz num quadro. */
export type Ferramenta =
  | { tipo: 'vaga'; vagaId: string }
  | { tipo: Exclude<TipoCelulaMapa, 'vaga'> }
  | { tipo: 'apagar' }

export function chave(linha: number, coluna: number): string {
  return `${linha}:${coluna}`
}

/** Quadros indexados por posição, para achar rápido o que há em (linha, coluna). */
export function indexar(celulas: CelulaMapa[]): Map<string, CelulaMapa> {
  return new Map(celulas.map((c) => [chave(c.linha, c.coluna), c]))
}

/**
 * Aplica a ferramenta no quadro (linha, coluna):
 * - corredor/entrada/saída: ocupa o quadro (substitui o que houver, inclusive vaga);
 * - apagar: esvazia o quadro;
 * - vaga: coloca a vaga ali. Se ela já estava em outro quadro, MOVE; se o destino tinha
 *   outra vaga, as duas TROCAM de lugar.
 */
export function aplicar(
  celulas: CelulaMapa[],
  linha: number,
  coluna: number,
  ferramenta: Ferramenta,
): CelulaMapa[] {
  const alvo = celulas.find((c) => c.linha === linha && c.coluna === coluna)

  if (ferramenta.tipo === 'apagar') return celulas.filter((c) => c !== alvo)

  if (ferramenta.tipo !== 'vaga') {
    if (alvo?.tipo === ferramenta.tipo) return celulas
    return [...celulas.filter((c) => c !== alvo), { linha, coluna, tipo: ferramenta.tipo }]
  }

  const origem = celulas.find((c) => c.tipo === 'vaga' && c.vagaId === ferramenta.vagaId)
  if (origem === alvo && alvo) return celulas
  const resto = celulas.filter((c) => c !== alvo && c !== origem)
  const nova: CelulaMapa = { linha, coluna, tipo: 'vaga', vagaId: ferramenta.vagaId }
  // Troca: a vaga que estava no destino vai para onde a outra estava.
  if (alvo?.tipo === 'vaga' && origem) {
    return [...resto, nova, { ...alvo, linha: origem.linha, coluna: origem.coluna }]
  }
  return [...resto, nova]
}

/** Muda o tamanho da grade; o que ficar fora é descartado (e contado, para avisar). */
export function redimensionar(
  celulas: CelulaMapa[],
  linhas: number,
  colunas: number,
): { celulas: CelulaMapa[]; descartados: number } {
  const dentro = celulas.filter((c) => c.linha < linhas && c.coluna < colunas)
  return { celulas: dentro, descartados: celulas.length - dentro.length }
}

/** Ordem natural de número (A-2 antes de A-10). */
function porNumero(a: Vaga, b: Vaga): number {
  return a.numero.localeCompare(b.numero, 'pt-BR', { numeric: true })
}

/** Vagas cadastradas que ainda não têm lugar no mapa, em ordem de número. */
export function vagasForaDoMapa(vagas: Vaga[], celulas: CelulaMapa[]): Vaga[] {
  const noMapa = new Set(celulas.map((c) => c.vagaId).filter(Boolean))
  return vagas.filter((v) => !noMapa.has(v.id)).sort(porNumero)
}

/** Coloca as vagas que estão fora do mapa nos quadros vazios, linha por linha. */
export function posicionarRestantes(
  celulas: CelulaMapa[],
  vagas: Vaga[],
  linhas: number,
  colunas: number,
): { celulas: CelulaMapa[]; semEspaco: number } {
  const ocupados = indexar(celulas)
  const fila = vagasForaDoMapa(vagas, celulas)
  const novas = [...celulas]
  for (let l = 0; l < linhas && fila.length; l++) {
    for (let c = 0; c < colunas && fila.length; c++) {
      if (!ocupados.has(chave(l, c))) {
        novas.push({ linha: l, coluna: c, tipo: 'vaga', vagaId: fila.shift()!.id })
      }
    }
  }
  return { celulas: novas, semEspaco: fila.length }
}

/** O mapa está montado quando há ao menos uma vaga nele (antes disso a visão Mapa convida a montá-lo). */
export function mapaConfigurado(mapa: MapaEstacionamento | null): boolean {
  return !!mapa?.celulas.some((c) => c.tipo === 'vaga')
}

/** Duas versões do mapa são iguais? (para saber se há alterações não salvas) */
export function mesmoMapa(a: MapaEstacionamento, b: MapaEstacionamento): boolean {
  const normalizar = (m: MapaEstacionamento) =>
    JSON.stringify({
      linhas: m.linhas,
      colunas: m.colunas,
      celulas: [...m.celulas]
        .sort((x, y) => x.linha - y.linha || x.coluna - y.coluna)
        .map((c) => [c.linha, c.coluna, c.tipo, c.vagaId ?? null]),
    })
  return normalizar(a) === normalizar(b)
}
