import type { RegistroDetalhado, ResumoVagas, TipoVeiculo, Vaga } from '../types'

export interface VagaNoMapa {
  vaga: Vaga
  /** Registro em aberto, quando a vaga está ocupada. */
  registro?: RegistroDetalhado
}

/** Junta cada vaga com o registro em aberto dela, em ordem natural de número (A-2 antes de A-10). */
export function montarMapa(vagas: Vaga[], abertos: RegistroDetalhado[]): VagaNoMapa[] {
  const porVaga = new Map(abertos.map((r) => [r.vagaId, r]))
  return [...vagas]
    .sort((a, b) => a.numero.localeCompare(b.numero, 'pt-BR', { numeric: true }))
    .map((vaga) => {
      const registro = porVaga.get(vaga.id)
      return registro ? { vaga, registro } : { vaga }
    })
}

export function filtrarPorTipo(mapa: VagaNoMapa[], tipo: TipoVeiculo | null): VagaNoMapa[] {
  return tipo ? mapa.filter((item) => item.vaga.tipo === tipo) : mapa
}

export function contarStatus(mapa: VagaNoMapa[]): ResumoVagas {
  const resumo: ResumoVagas = { total: mapa.length, livre: 0, ocupada: 0, manutencao: 0 }
  for (const { vaga } of mapa) resumo[vaga.status]++
  return resumo
}
