import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import AppLayout from '../layouts/AppLayout.vue'
import { useAuthStore } from '../stores/auth'
import { decidirNavegacao } from './guarda'

// Telas ainda não implementadas usam esta página provisória (são feitas nas etapas 4B–4D).
const EmConstrucao = () => import('../views/EmConstrucaoView.vue')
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
      { path: 'historico', name: 'historico', component: EmConstrucao, meta: { titulo: 'Histórico' } },
      { path: 'clientes', name: 'clientes', component: () => import('../views/ClientesView.vue'), meta: { titulo: 'Clientes' } },
      { path: 'clientes/:id', name: 'cliente-detalhe', component: () => import('../views/ClienteDetalheView.vue'), props: true, meta: { titulo: 'Cliente' } },
      { path: 'veiculos', name: 'veiculos', component: () => import('../views/VeiculosView.vue'), meta: { titulo: 'Veículos' } },
      { path: 'admin/vagas', name: 'admin-vagas', component: EmConstrucao, meta: { titulo: 'Vagas', papeis: SO_ADMIN } },
      { path: 'admin/usuarios', name: 'admin-usuarios', component: EmConstrucao, meta: { titulo: 'Usuários', papeis: SO_ADMIN } },
      { path: 'admin/precos', name: 'admin-precos', component: EmConstrucao, meta: { titulo: 'Tabela de preços', papeis: SO_ADMIN } },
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
