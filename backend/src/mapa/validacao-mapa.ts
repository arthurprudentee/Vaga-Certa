// Regras do mapa que dependem do conjunto (não de um campo só). Função pura, testada à parte.

import type { CelulaMapa, MapaEstacionamento } from '../domain';

/**
 * Devolve a lista de problemas do mapa (vazia = válido):
 * - todo quadro dentro da grade;
 * - no máximo um item por quadro;
 * - quadro de vaga aponta para uma vaga existente, e cada vaga aparece uma vez só;
 * - corredor, entrada e saída não levam vagaId.
 */
export function problemasDoMapa(
  mapa: Pick<MapaEstacionamento, 'linhas' | 'colunas' | 'celulas'>,
  vagasExistentes: ReadonlySet<string>,
): string[] {
  const problemas: string[] = [];
  const posicoes = new Set<string>();
  const vagasUsadas = new Set<string>();

  for (const c of mapa.celulas) {
    const onde = `quadro (linha ${c.linha + 1}, coluna ${c.coluna + 1})`;
    if (c.linha >= mapa.linhas || c.coluna >= mapa.colunas) {
      problemas.push(
        `${onde} está fora da grade de ${mapa.linhas}x${mapa.colunas}`,
      );
      continue;
    }
    const chave = `${c.linha}:${c.coluna}`;
    if (posicoes.has(chave)) problemas.push(`${onde} tem mais de um item`);
    posicoes.add(chave);

    if (c.tipo === 'vaga') {
      if (!c.vagaId) {
        problemas.push(`${onde}: informe a vaga (vagaId)`);
      } else if (!vagasExistentes.has(c.vagaId)) {
        problemas.push(`${onde}: vaga não encontrada`);
      } else if (vagasUsadas.has(c.vagaId)) {
        problemas.push(`${onde}: a mesma vaga aparece mais de uma vez no mapa`);
      } else {
        vagasUsadas.add(c.vagaId);
      }
    } else if (c.vagaId) {
      problemas.push(`${onde}: ${c.tipo} não leva vagaId`);
    }
  }
  return problemas;
}

/** Ao ler: descarta quadros de vagas que foram excluídas depois que o mapa foi salvo. */
export function semVagasExcluidas(
  celulas: CelulaMapa[],
  vagasExistentes: ReadonlySet<string>,
): CelulaMapa[] {
  return celulas.filter(
    (c) => c.tipo !== 'vaga' || (!!c.vagaId && vagasExistentes.has(c.vagaId)),
  );
}
