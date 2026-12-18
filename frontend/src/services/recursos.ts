// Funções tipadas para cada recurso da API usado pelas telas.

import type {
  Cliente,
  CelulaMapa,
  ClienteDetalhado,
  ContratoComMensalidades,
  ContratoMensalista,
  FormaPagamento,
  PapelUsuario,
  SituacaoContrato,
  StatusRegistro,
  TabelaPreco,
  Usuario,
  MapaEstacionamento,
  MensalistaDoVeiculo,
  Pagina,
  PreviaSaida,
  RegistroDetalhado,
  RelatorioFinanceiro,
  RelatorioInformativo,
  RelatorioOperacional,
  ResumoCaixa,
  ResumoVagas,
  StatusVaga,
  TipoVeiculo,
  TurnoCaixa,
  Vaga,
  Veiculo,
  VeiculoDetalhado,
} from '../types'
import { api } from './api'

function query(params: Record<string, string | number | undefined>): string {
  const pares = Object.entries(params).filter(
    (par): par is [string, string | number] => par[1] !== undefined && par[1] !== '',
  )
  return pares.length ? `?${new URLSearchParams(pares.map(([k, v]) => [k, String(v)]))}` : ''
}

/** Busca todas as páginas de uma listagem paginada (máx. 100 por página). */
async function todasAsPaginas<T>(
  buscar: (pagina: number) => Promise<Pagina<T>>,
): Promise<T[]> {
  const itens: T[] = []
  for (let pagina = 1; ; pagina++) {
    const resposta = await buscar(pagina)
    itens.push(...resposta.itens)
    if (itens.length >= resposta.total || resposta.itens.length === 0) return itens
  }
}

export const vagasApi = {
  listar: (filtro: { status?: StatusVaga; tipo?: TipoVeiculo } = {}) =>
    api.get<Vaga[]>(`/vagas${query(filtro)}`),
  resumo: () => api.get<ResumoVagas>('/vagas/resumo'),
}

export interface FiltroPaginado {
  busca?: string
  pagina?: number
  porPagina?: number
}

export interface DadosVeiculo {
  placa: string
  tipo: TipoVeiculo
  clienteId: string
  modelo?: string
  cor?: string
}

/** Na edição, `null` apaga o campo opcional. */
export interface AlteracaoVeiculo {
  placa?: string
  tipo?: TipoVeiculo
  clienteId?: string
  modelo?: string | null
  cor?: string | null
}

export const veiculosApi = {
  listar: (filtro: FiltroPaginado & { clienteId?: string } = {}) =>
    api.get<Pagina<VeiculoDetalhado>>(`/veiculos${query({ ...filtro })}`),
  obter: (id: string) => api.get<VeiculoDetalhado>(`/veiculos/${id}`),
  porPlaca: (placa: string) =>
    api.get<VeiculoDetalhado>(`/veiculos/placa/${encodeURIComponent(placa)}`),
  criar: (dados: DadosVeiculo) => api.post<Veiculo>('/veiculos', dados),
  atualizar: (id: string, dados: AlteracaoVeiculo) => api.patch<Veiculo>(`/veiculos/${id}`, dados),
  remover: (id: string) => api.delete(`/veiculos/${id}`),
}

export interface DadosCliente {
  nome: string
  cpf: string
  telefone: string
  email?: string
}

export interface AlteracaoCliente {
  nome?: string
  cpf?: string
  telefone?: string
  email?: string | null
}

export const clientesApi = {
  listar: (filtro: FiltroPaginado = {}) =>
    api.get<Pagina<Cliente>>(`/clientes${query({ ...filtro })}`),
  buscar: (busca: string) =>
    api.get<Pagina<Cliente>>(`/clientes${query({ busca, porPagina: 10 })}`),
  obter: (id: string) => api.get<ClienteDetalhado>(`/clientes/${id}`),
  criar: (dados: DadosCliente) => api.post<Cliente>('/clientes', dados),
  atualizar: (id: string, dados: AlteracaoCliente) => api.patch<Cliente>(`/clientes/${id}`, dados),
  remover: (id: string) => api.delete(`/clientes/${id}`),
}

export const registrosApi = {
  emAberto: () =>
    todasAsPaginas((pagina) =>
      api.get<Pagina<RegistroDetalhado>>(
        `/registros${query({ status: 'em_aberto', pagina, porPagina: 100 })}`,
      ),
    ),
  entrada: (placa: string, vagaId: string) =>
    api.post<RegistroDetalhado>('/registros/entrada', { placa, vagaId }),
  previa: (id: string) => api.get<PreviaSaida>(`/registros/${id}/valor`),
  /** `valorConfirmado`: o valor mostrado ao operador; se mudou, a API recusa (409). */
  saida: (id: string, dados: { formaPagamento?: FormaPagamento; valorConfirmado?: number }) =>
    api.post<RegistroDetalhado>(`/registros/${id}/saida`, dados),
  cancelar: (id: string) => api.post<RegistroDetalhado>(`/registros/${id}/cancelar`),
}

// ---------- Administração e histórico (4D) ----------

export interface DadosVaga {
  numero: string
  tipo: TipoVeiculo
  status?: 'livre' | 'manutencao'
  observacoes?: string
}

export interface AlteracaoVaga {
  numero?: string
  tipo?: TipoVeiculo
  status?: 'livre' | 'manutencao'
  observacoes?: string | null
}

export const vagasAdminApi = {
  criar: (dados: DadosVaga) => api.post<Vaga>('/vagas', dados),
  atualizar: (id: string, dados: AlteracaoVaga) => api.patch<Vaga>(`/vagas/${id}`, dados),
  remover: (id: string) => api.delete(`/vagas/${id}`),
}

export interface DadosUsuario {
  nome: string
  email: string
  senha: string
  papel: PapelUsuario
}

export interface AlteracaoUsuario {
  nome?: string
  senha?: string
  papel?: PapelUsuario
  ativo?: boolean
}

export const usuariosApi = {
  listar: () => api.get<Usuario[]>('/usuarios'),
  criar: (dados: DadosUsuario) => api.post<Usuario>('/usuarios', dados),
  atualizar: (id: string, dados: AlteracaoUsuario) => api.patch<Usuario>(`/usuarios/${id}`, dados),
}

export const precosApi = {
  listar: () => api.get<TabelaPreco[]>('/precos'),
  atualizar: (tipo: TipoVeiculo, dados: Omit<TabelaPreco, 'tipo'>) =>
    api.put<TabelaPreco>(`/precos/${tipo}`, dados),
}

export interface FiltroRegistros extends FiltroPaginado {
  status?: StatusRegistro
  placa?: string
  de?: string
  ate?: string
  /** Qual data `de`/`ate` filtram (padrão: entrada). */
  periodoPor?: 'entrada' | 'saida'
}

export const historicoApi = {
  listar: (filtro: FiltroRegistros) =>
    api.get<Pagina<RegistroDetalhado>>(`/registros${query({ ...filtro })}`),
}

export const caixaApi = {
  /** Recebido nas saídas entre `de` e `ate` (ISO) e estimativa dos estacionados agora. */
  resumo: (de: string, ate: string) => api.get<ResumoCaixa>(`/registros/caixa${query({ de, ate })}`),
}

export interface FiltroCaixas {
  pagina?: number
  porPagina?: number
  situacao?: 'aberto' | 'fechado'
  /** Só administradores (o porteiro sempre vê apenas os próprios). */
  usuarioId?: string
  de?: string
  ate?: string
}

/** Turnos de caixa: cada operador abre e fecha o próprio. */
export const caixasApi = {
  atual: async () => (await api.get<{ caixa: TurnoCaixa | null }>('/caixas/atual')).caixa,
  abrir: (fundoTroco: number) => api.post<TurnoCaixa>('/caixas/abrir', { fundoTroco }),
  fechar: (id: string, dados: { dinheiroContado: number; observacoes?: string }) =>
    api.post<TurnoCaixa>(`/caixas/${id}/fechar`, dados),
  obter: (id: string) => api.get<TurnoCaixa>(`/caixas/${id}`),
  listar: (filtro: FiltroCaixas) => api.get<Pagina<TurnoCaixa>>(`/caixas${query({ ...filtro })}`),
}

/** Período dos relatórios: instantes ISO e o fuso (IANA) para separar dias e horas. */
export interface PeriodoRelatorio {
  de: string
  ate: string
  fuso: string
}

export const relatoriosApi = {
  informativo: (p: PeriodoRelatorio) =>
    api.get<RelatorioInformativo>(`/relatorios/informativo${query({ ...p })}`),
  operacional: (p: PeriodoRelatorio) =>
    api.get<RelatorioOperacional>(`/relatorios/operacional${query({ ...p })}`),
  financeiro: (p: PeriodoRelatorio) =>
    api.get<RelatorioFinanceiro>(`/relatorios/financeiro${query({ ...p })}`),
}

export interface DadosContrato {
  clienteId: string
  veiculoIds: string[]
  valorMensal: number
  carenciaDias?: number
  /** ISO: início da cobertura (os vencimentos caem todo mês neste dia). */
  inicio: string
  observacoes?: string
}

/** Na edição o cliente e o início não mudam; `null` apaga as observações. */
export interface AlteracaoContrato {
  veiculoIds?: string[]
  valorMensal?: number
  carenciaDias?: number
  observacoes?: string | null
}

/** Contratos de mensalistas: admin cria/edita/encerra; todos recebem mensalidades no caixa. */
export const mensalistasApi = {
  /** Sem situação: só os contratos ativos. */
  listar: (filtro: FiltroPaginado & { situacao?: SituacaoContrato } = {}) =>
    api.get<Pagina<ContratoMensalista>>(`/mensalistas${query({ ...filtro })}`),
  obter: (id: string) => api.get<ContratoComMensalidades>(`/mensalistas/${id}`),
  doVeiculo: (veiculoId: string) =>
    api.get<MensalistaDoVeiculo>(`/mensalistas/veiculo/${veiculoId}`),
  doCliente: (clienteId: string) =>
    api.get<ContratoMensalista[]>(`/mensalistas/cliente/${clienteId}`),
  criar: (dados: DadosContrato) => api.post<ContratoMensalista>('/mensalistas', dados),
  atualizar: (id: string, dados: AlteracaoContrato) =>
    api.patch<ContratoMensalista>(`/mensalistas/${id}`, dados),
  encerrar: (id: string) => api.post<ContratoMensalista>(`/mensalistas/${id}/encerrar`),
  /** Exige o caixa do operador aberto. */
  pagar: (id: string, dados: { meses: number; formaPagamento: FormaPagamento }) =>
    api.post<ContratoComMensalidades>(`/mensalistas/${id}/mensalidades`, dados),
}

export const mapaApi = {
  obter: () => api.get<MapaEstacionamento>('/mapa'),
  salvar: (dados: { linhas: number; colunas: number; celulas: CelulaMapa[] }) =>
    api.put<MapaEstacionamento>('/mapa', dados),
}
