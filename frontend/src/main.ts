import '@fontsource-variable/inter'
import { createPinia } from 'pinia'
import 'primeicons/primeicons.css'
import PrimeVue from 'primevue/config'
import ConfirmationService from 'primevue/confirmationservice'
import ToastService from 'primevue/toastservice'
import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'
import { definirAoExpirarSessao } from './services/api'
import { useAuthStore } from './stores/auth'
import { TemaVagaCerta } from './tema'
import './composables/useTema' // aplica o tema salvo (claro/escuro) antes de montar
import './styles/global.css'
import { localePtBr } from './utils/locale-pt-br'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(PrimeVue, {
  theme: {
    preset: TemaVagaCerta,
    options: { darkModeSelector: '.tema-escuro' },
  },
  locale: localePtBr,
})
app.use(ToastService)
app.use(ConfirmationService)

const auth = useAuthStore()

// Token expirado ou usuário desativado: volta ao login, lembrando onde estava.
definirAoExpirarSessao(() => {
  if (!auth.logado) return
  auth.logout()
  const atual = router.currentRoute.value
  void router.replace({ name: 'login', query: { expirou: '1', voltar: atual.fullPath } })
})

// Confere o token salvo antes de mostrar a primeira tela.
void auth.validarSessao().finally(() => app.mount('#app'))
