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
      { rota: 'caixa', rotulo: 'Caixa', icone: 'pi pi-wallet' },
    ],
  },
  {
    titulo: 'Cadastros',
    itens: [
      { rota: 'clientes', rotulo: 'Clientes', icone: 'pi pi-users' },
      { rota: 'veiculos', rotulo: 'Veículos', icone: 'pi pi-id-card' },
    ],
  },
  {
    titulo: 'Administração',
    itens: [
      { rota: 'admin-vagas', rotulo: 'Vagas', icone: 'pi pi-map' },
      { rota: 'admin-mapa', rotulo: 'Mapa do estacionamento', icone: 'pi pi-objects-column' },
      { rota: 'admin-usuarios', rotulo: 'Usuários', icone: 'pi pi-user-edit' },
      { rota: 'admin-precos', rotulo: 'Tabela de preços', icone: 'pi pi-dollar' },
    ],
  },
]
