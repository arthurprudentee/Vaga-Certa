import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import AppLayout from '../layouts/AppLayout.vue'
import { useAuthStore } from '../stores/auth'
import { decidirNavegacao } from './guarda'

const SO_ADMIN = ['administrador' as const]

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { publica: true, titulo: 'Entrar' },
  },
  {
    path: '/',
    component: AppLayout,
    children: [
      { path: '', name: 'painel', component: () => import('../views/PainelView.vue'), meta: { titulo: 'Painel de vagas' } },
      { path: 'estacionados', name: 'estacionados', component: () => import('../views/EstacionadosView.vue'), meta: { titulo: 'Estacionados agora' } },
      { path: 'historico', name: 'historico', component: () => import('../views/HistoricoView.vue'), meta: { titulo: 'Histórico' } },
      { path: 'caixa', name: 'caixa', component: () => import('../views/CaixaView.vue'), meta: { titulo: 'Resumo do caixa' } },
      { path: 'turnos', name: 'turnos', component: () => import('../views/TurnosView.vue'), meta: { titulo: 'Abertura e fechamento de caixa' } },
      { path: 'clientes', name: 'clientes', component: () => import('../views/ClientesView.vue'), meta: { titulo: 'Clientes' } },
      { path: 'clientes/:id', name: 'cliente-detalhe', component: () => import('../views/ClienteDetalheView.vue'), props: true, meta: { titulo: 'Cliente' } },
      { path: 'mensalistas', name: 'mensalistas', component: () => import('../views/MensalistasView.vue'), meta: { titulo: 'Mensalistas' } },
      { path: 'veiculos', name: 'veiculos', component: () => import('../views/VeiculosView.vue'), meta: { titulo: 'Veículos' } },
      { path: 'admin/vagas', name: 'admin-vagas', component: () => import('../views/admin/AdminVagasView.vue'), meta: { titulo: 'Vagas', papeis: SO_ADMIN } },
      { path: 'admin/usuarios', name: 'admin-usuarios', component: () => import('../views/admin/AdminUsuariosView.vue'), meta: { titulo: 'Usuários', papeis: SO_ADMIN } },
      { path: 'relatorios', redirect: { name: 'relatorio-financeiro' } },
      { path: 'relatorios/financeiro', name: 'relatorio-financeiro', component: () => import('../views/relatorios/RelatorioFinanceiroView.vue'), meta: { titulo: 'Relatório financeiro', papeis: SO_ADMIN } },
      { path: 'relatorios/operacional', name: 'relatorio-operacional', component: () => import('../views/relatorios/RelatorioOperacionalView.vue'), meta: { titulo: 'Relatório operacional', papeis: SO_ADMIN } },
      { path: 'relatorios/informativo', name: 'relatorio-informativo', component: () => import('../views/relatorios/RelatorioInformativoView.vue'), meta: { titulo: 'Relatório informativo', papeis: SO_ADMIN } },
      { path: 'admin/precos', name: 'admin-precos', component: () => import('../views/admin/AdminPrecosView.vue'), meta: { titulo: 'Tabela de preços', papeis: SO_ADMIN } },
    ],
  },
  { path: '/:caminho(.*)*', redirect: '/' },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((destino) => {
  const auth = useAuthStore()
  return decidirNavegacao(destino, auth.usuario?.papel ?? null)
})

router.afterEach((destino) => {
  document.title = destino.meta.titulo ? `${destino.meta.titulo} · Vaga Certa` : 'Vaga Certa'
})
