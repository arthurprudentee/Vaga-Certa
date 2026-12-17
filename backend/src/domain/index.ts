// Tipos do domínio no formato trafegado pela API (datas como string ISO).
// Mantenha em sincronia com frontend/src/types/index.ts e com prisma/schema.prisma.

export type PapelUsuario = 'administrador' | 'porteiro';
export type TipoVeiculo = 'carro' | 'moto' | 'van' | 'caminhao';
export type StatusVaga = 'livre' | 'ocupada' | 'manutencao';
export type StatusRegistro = 'em_aberto' | 'finalizado' | 'cancelado';
export type FormaPagamento = 'dinheiro' | 'pix' | 'debito' | 'credito';

/** Quem opera o sistema (tem login). */
export interface Usuario {
  id: string;
  nome: string;
  email: string;
  papel: PapelUsuario;
  ativo: boolean;
  criadoEm: string;
}

/** Dono dos veículos (não tem login). */
export interface Cliente {
  id: string;
  nome: string;
  cpf: string;
  telefone: string;
  email?: string;
  criadoEm: string;
}

export interface Veiculo {
  id: string;
  placa: string;
  modelo?: string;
  cor?: string;
  tipo: TipoVeiculo;
  clienteId: string;
}

export interface Vaga {
  id: string;
  numero: string;
  /** Tipo de veículo que a vaga comporta. */
  tipo: TipoVeiculo;
  status: StatusVaga;
  observacoes?: string;
}

export interface RegistroEstacionamento {
  id: string;
  vagaId: string;
  veiculoId: string;
  entrada: string;
  saida?: string;
  status: StatusRegistro;
  valorCobrado?: number;
  usuarioEntradaId: string;
  usuarioSaidaId?: string;
  /** Só nas saídas cobradas. */
  formaPagamento?: FormaPagamento;
  /** Turno de caixa em que a saída foi lançada. */
  caixaId?: string;
  /** Contrato de mensalista pelo qual o veículo entrou (ausente = avulso). */
  contratoId?: string;
}

// ---------- Respostas compostas da API ----------

/** Resposta de listagens paginadas. */
export interface Pagina<T> {
  itens: T[];
  total: number;
  pagina: number;
  porPagina: number;
}

/** GET /clientes/:id — cliente com seus veículos. */
export interface ClienteDetalhado extends Cliente {
  veiculos: Veiculo[];
}

/** GET /veiculos/:id e /veiculos/placa/:placa — veículo com o dono. */
export interface VeiculoDetalhado extends Veiculo {
  cliente: Pick<Cliente, 'id' | 'nome' | 'cpf' | 'telefone'>;
}

/** GET /vagas/resumo — contagem de vagas por status. */
export interface ResumoVagas {
  total: number;
  livre: number;
  ocupada: number;
  manutencao: number;
}

// ---------- Cobrança e registros ----------

/** Preço por tipo de veículo (valores em reais). */
export interface TabelaPreco {
  tipo: TipoVeiculo;
  primeiraHora: number;
  horaAdicional: number;
  diariaMaxima: number;
  toleranciaMinutos: number;
}

/** Registro com os dados necessários para exibir em tela. */
export interface RegistroDetalhado extends RegistroEstacionamento {
  vaga: Pick<Vaga, 'id' | 'numero'>;
  veiculo: Pick<Veiculo, 'id' | 'placa' | 'tipo' | 'modelo'>;
  cliente: Pick<Cliente, 'id' | 'nome'>;
}

/** GET /registros/:id/valor — quanto custaria sair agora. */
export interface PreviaSaida {
  registroId: string;
  entrada: string;
  saida: string;
  minutos: number;
  /** 0 quando o mensalista sai isento. */
  valor: number;
  /** Só quando o veículo entrou como mensalista. */
  mensalista?: {
    contratoId: string;
    situacao: SituacaoContrato;
    pagoAte: string;
    /** false = contrato atrasado ou encerrado: paga como avulso. */
    isento: boolean;
  };
}

/**
 * Quantidade de lançamentos e valor recebido num grupo (tipo de veículo, operador,
 * forma de pagamento). Em `porForma` e `porOperador`, `saidas` conta também os
 * pagamentos de mensalidade.
 */
export interface TotalCaixa {
  saidas: number;
  total: number;
}

/** GET /registros/caixa — resumo do que entrou no caixa num período. */
export interface ResumoCaixa {
  de: string;
  ate: string;
  /** Soma dos valores cobrados nas saídas e das mensalidades pagas no período. */
  totalRecebido: number;
  /** Mensalidades pagas no período (`saidas` = número de pagamentos). */
  mensalidades: TotalCaixa;
  /** Saídas finalizadas no período (inclui as dentro da tolerância). */
  saidas: number;
  /** Saídas sem cobrança (R$ 0,00): dentro da tolerância ou mensalistas isentos. */
  saidasSemCobranca: number;
  /** Recebido nas saídas dividido pelas saídas cobradas (mensalidades não entram). */
  ticketMedio: number;
  /** Entradas canceladas no período (sem cobrança). */
  cancelamentos: number;
  /** Os 4 tipos de veículo, mesmo os sem movimento (só saídas). */
  porTipo: (TotalCaixa & { tipo: TipoVeiculo })[];
  /** Quem registrou saídas e mensalidades, do maior para o menor valor. */
  porOperador: (TotalCaixa & { usuarioId: string; nome: string })[];
  /** As 4 formas de pagamento, mesmo as sem movimento (saídas sem cobrança não entram). */
  porForma: (TotalCaixa & { forma: FormaPagamento })[];
  /** Veículos estacionados agora e quanto pagariam se saíssem neste instante. */
  emAberto: { veiculos: number; valorEstimado: number; calculadoEm: string };
}

// ---------- Mensalistas ----------

/**
 * Situação do contrato num instante:
 * - em_dia: dentro do período pago;
 * - carencia: venceu há no máximo `carenciaDias` dias (ainda entra isento, com aviso);
 * - atrasado: passou da carência (paga como avulso até quitar);
 * - encerrado: contrato encerrado pelo administrador.
 */
export type SituacaoContrato = 'em_dia' | 'carencia' | 'atrasado' | 'encerrado';

/** GET /mensalistas/:id — contrato de mensalista. */
export interface ContratoMensalista {
  id: string;
  cliente: Pick<Cliente, 'id' | 'nome' | 'cpf' | 'telefone'>;
  /** Veículos cobertos (só um de cada vez entra como mensalista). */
  veiculos: Pick<Veiculo, 'id' | 'placa' | 'tipo' | 'modelo'>[];
  valorMensal: number;
  carenciaDias: number;
  inicio: string;
  /** Fim da cobertura paga (= vencimento). Igual a `inicio` enquanto nada foi pago. */
  pagoAte: string;
  situacao: SituacaoContrato;
  encerradoEm?: string;
  observacoes?: string;
  criadoEm: string;
}

/** Pagamento de mensalidade, lançado no caixa do operador. */
export interface Mensalidade {
  id: string;
  contratoId: string;
  meses: number;
  valor: number;
  /** Período coberto: de `periodoInicio` até `periodoFim` (exclusive). */
  periodoInicio: string;
  periodoFim: string;
  formaPagamento: FormaPagamento;
  caixaId: string;
  operador: { id: string; nome: string };
  pagoEm: string;
}

/** GET /mensalistas/:id/mensalidades e resposta do pagamento. */
export interface ContratoComMensalidades extends ContratoMensalista {
  /** Mais recentes primeiro. */
  mensalidades: Mensalidade[];
}

/** GET /mensalistas/veiculo/:veiculoId — usado na entrada. */
export interface MensalistaDoVeiculo {
  /** Contrato ativo do dono que cobre o veículo (null = avulso). */
  contrato: ContratoMensalista | null;
  /** Placa do outro veículo do contrato que já está estacionado como mensalista. */
  outroVeiculoEstacionado?: string;
}

// ---------- Turnos de caixa ----------

/** Totais de um turno de caixa, calculados a partir das saídas e mensalidades lançadas nele. */
export interface TotaisTurno {
  /** Saídas lançadas no turno (inclui as dentro da tolerância e as de mensalistas). */
  saidas: number;
  saidasSemCobranca: number;
  /** Mensalidades recebidas no turno (`saidas` = número de pagamentos). */
  mensalidades: TotalCaixa;
  /** Soma de todas as formas de pagamento (saídas + mensalidades). */
  recebido: number;
  /** As 4 formas, mesmo as sem movimento (saídas + mensalidades). */
  porForma: (TotalCaixa & { forma: FormaPagamento })[];
  /** Fundo de troco + recebido em dinheiro: o que deveria estar na gaveta. */
  dinheiroEsperado: number;
  /** Contado − esperado (positivo = sobra, negativo = falta). Só no caixa fechado. */
  diferenca?: number;
}

/** GET /caixas/:id — turno de caixa de um operador. */
export interface TurnoCaixa {
  id: string;
  operador: { id: string; nome: string };
  abertoEm: string;
  fundoTroco: number;
  fechadoEm?: string;
  fechadoPor?: { id: string; nome: string };
  dinheiroContado?: number;
  observacoes?: string;
  totais: TotaisTurno;
}

// ---------- Mapa do estacionamento ----------

export type TipoCelulaMapa = 'vaga' | 'corredor' | 'entrada' | 'saida';

/** Um quadro preenchido da grade (linha e coluna começam em 0). */
export interface CelulaMapa {
  linha: number;
  coluna: number;
  tipo: TipoCelulaMapa;
  /** Só quando `tipo` = 'vaga'. */
  vagaId?: string;
}

/** GET/PUT /mapa — grade do estacionamento. Quadros vazios não aparecem em `celulas`. */
export interface MapaEstacionamento {
  linhas: number;
  colunas: number;
  celulas: CelulaMapa[];
  /** Ausente enquanto o administrador não salvou nenhum mapa. */
  atualizadoEm?: string;
}

// ---------- Relatórios ----------

/** Período pedido: instantes ISO e o fuso (IANA) usado para agrupar por dia e por hora. */
export interface PeriodoRelatorio {
  de: string;
  ate: string;
  fuso: string;
}

/** Faixas de permanência usadas nos relatórios. */
export type FaixaPermanencia =
  | 'ate_tolerancia'
  | 'ate_1h'
  | '1h_3h'
  | '3h_6h'
  | '6h_12h'
  | '12h_24h'
  | 'mais_24h';

/** GET /relatorios/informativo — cadastros e clientes mais frequentes. */
export interface RelatorioInformativo extends PeriodoRelatorio {
  clientes: {
    total: number;
    /** Cadastrados no período. */
    novos: number;
    /** Clientes que estacionaram ao menos uma vez no período. */
    comMovimento: number;
  };
  veiculos: {
    total: number;
    novos: number;
    /** Os 4 tipos, mesmo os sem veículos. */
    porTipo: { tipo: TipoVeiculo; total: number }[];
  };
  /** Situação atual das vagas (não depende do período). */
  vagas: {
    total: number;
    porTipo: {
      tipo: TipoVeiculo;
      total: number;
      livre: number;
      ocupada: number;
      manutencao: number;
    }[];
  };
  usuarios: {
    ativos: number;
    inativos: number;
    administradores: number;
    porteiros: number;
  };
  /** Até 10 clientes com mais entradas no período (entradas canceladas não contam). */
  clientesFrequentes: {
    clienteId: string;
    nome: string;
    visitas: number;
    /** Valor pago nas visitas já encerradas. */
    totalPago: number;
    ultimaVisita: string;
  }[];
}

/** GET /relatorios/operacional — movimento, permanência e ocupação. */
export interface RelatorioOperacional extends PeriodoRelatorio {
  entradas: number;
  saidas: number;
  cancelamentos: number;
  /** Média das permanências das saídas do período. */
  permanenciaMediaMinutos: number;
  /** Tempo ocupado ÷ tempo disponível das vagas (0 a 1), até agora se o período não terminou. */
  ocupacaoMedia: number;
  /** Maior número de veículos estacionados ao mesmo tempo no período. */
  pico: { veiculos: number; em: string | null };
  /** Um item por dia do período (no fuso pedido), mesmo os sem movimento. */
  porDia: { dia: string; entradas: number; saidas: number }[];
  /** 24 itens: hora do dia (0 a 23). */
  porHora: { hora: number; entradas: number; saidas: number }[];
  porTipo: {
    tipo: TipoVeiculo;
    entradas: number;
    saidas: number;
    permanenciaMediaMinutos: number;
    ocupacaoMedia: number;
  }[];
  porFaixa: { faixa: FaixaPermanencia; saidas: number }[];
  /** Todas as vagas, pela ordem do número. */
  vagas: {
    vagaId: string;
    numero: string;
    tipo: TipoVeiculo;
    usos: number;
    minutosOcupada: number;
    ocupacao: number;
  }[];
  /** Quem registrou entradas, saídas e cancelamentos no período. */
  operadores: {
    usuarioId: string;
    nome: string;
    entradas: number;
    saidas: number;
    cancelamentos: number;
  }[];
}

/** GET /relatorios/financeiro — faturamento do período (pela data de saída). */
export interface RelatorioFinanceiro extends PeriodoRelatorio {
  /** Receita das saídas (avulsos). As mensalidades ficam à parte, em `mensalidades`. */
  receita: number;
  /** Mensalidades pagas no período (pela data do pagamento). */
  mensalidades: { pagamentos: number; receita: number };
  saidas: number;
  saidasSemCobranca: number;
  /** Receita ÷ saídas cobradas. */
  ticketMedio: number;
  /** Receita ÷ dias do período. */
  mediaDiaria: number;
  /** Período de mesma duração imediatamente anterior, para comparação. */
  periodoAnterior: {
    de: string;
    ate: string;
    receita: number;
    saidas: number;
    /** Variação da receita (0.1 = +10%); null se o anterior não teve receita. */
    variacao: number | null;
  };
  porDia: { dia: string; saidas: number; receita: number }[];
  porTipo: {
    tipo: TipoVeiculo;
    saidas: number;
    receita: number;
    ticketMedio: number;
    /** Parte da receita total (0 a 1). */
    participacao: number;
  }[];
  porFaixa: { faixa: FaixaPermanencia; saidas: number; receita: number }[];
  porOperador: {
    usuarioId: string;
    nome: string;
    saidas: number;
    receita: number;
  }[];
  /** As 10 maiores cobranças do período. */
  maioresCobrancas: {
    registroId: string;
    placa: string;
    cliente: string;
    entrada: string;
    saida: string;
    valor: number;
  }[];
  /** Veículos estacionados agora e quanto pagariam se saíssem neste instante. */
  aReceber: { veiculos: number; valorEstimado: number; calculadoEm: string };
}
