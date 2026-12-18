// Itens do menu lateral. A permissão de cada item vem da própria rota (meta.papeis),
// então menu e proteção de rotas nunca ficam diferentes.

export interface ItemMenu {
  rota: string
  rotulo: string
  icone: string
}

export interface GrupoMenu {
  titulo: string
  itens: ItemMenu[]
}

export const MENU: GrupoMenu[] = [
  {
    titulo: 'Operação',
    itens: [
      { rota: 'painel', rotulo: 'Painel de vagas', icone: 'pi pi-th-large' },
      { rota: 'estacionados', rotulo: 'Estacionados agora', icone: 'pi pi-car' },
      { rota: 'historico', rotulo: 'Histórico', icone: 'pi pi-history' },
      { rota: 'turnos', rotulo: 'Abrir / fechar caixa', icone: 'pi pi-lock-open' },
      { rota: 'caixa', rotulo: 'Resumo do caixa', icone: 'pi pi-wallet' },
    ],
  },
  {
    titulo: 'Cadastros',
    itens: [
      { rota: 'clientes', rotulo: 'Clientes', icone: 'pi pi-users' },
      { rota: 'veiculos', rotulo: 'Veículos', icone: 'pi pi-id-card' },
      { rota: 'mensalistas', rotulo: 'Mensalistas', icone: 'pi pi-calendar' },
    ],
  },
  {
    titulo: 'Relatórios',
    itens: [
      { rota: 'relatorio-financeiro', rotulo: 'Financeiro', icone: 'pi pi-chart-line' },
      { rota: 'relatorio-operacional', rotulo: 'Operacional', icone: 'pi pi-chart-bar' },
      { rota: 'relatorio-informativo', rotulo: 'Informativo', icone: 'pi pi-info-circle' },
    ],
  },
  {
    titulo: 'Administração',
    itens: [
      { rota: 'admin-vagas', rotulo: 'Vagas', icone: 'pi pi-map' },
      { rota: 'admin-usuarios', rotulo: 'Usuários', icone: 'pi pi-user-edit' },
      { rota: 'admin-precos', rotulo: 'Tabela de preços', icone: 'pi pi-dollar' },
    ],
  },
]
