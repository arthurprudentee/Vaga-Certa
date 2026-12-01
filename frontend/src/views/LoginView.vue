<script setup lang="ts">
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Password from 'primevue/password'
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { mensagemDeErro } from '../services/api'
import BotaoTema from '../components/BotaoTema.vue'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const email = ref('')
const senha = ref('')
const carregando = ref(false)
const erro = ref('')

const sessaoExpirou = computed(() => route.query['expirou'] === '1')

async function entrar() {
  erro.value = ''
  if (!email.value || !senha.value) {
    erro.value = 'Informe email e senha'
    return
  }
  carregando.value = true
  try {
    await auth.login(email.value.trim(), senha.value)
    // Volta para a página que a pessoa tentou abrir antes do login (só caminhos internos).
    const voltar = route.query['voltar']
    const destino = typeof voltar === 'string' && voltar.startsWith('/') ? voltar : '/'
    await router.replace(destino)
  } catch (e) {
    erro.value = mensagemDeErro(e)
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <div class="tela">
    <!-- Painel da marca (computador) -->
    <section class="vitrine" aria-hidden="true">
      <div class="marca">
        <span class="marca-icone"><i class="pi pi-car" /></span>
        <span class="marca-nome">Vaga Certa</span>
      </div>
      <div class="vitrine-texto">
        <h2>Seu estacionamento,<br />sob controle.</h2>
        <p>Vagas em tempo real, entrada e saída em segundos e cobrança calculada automaticamente.</p>
        <ul>
          <li><i class="pi pi-th-large" /> Mapa de vagas ao vivo</li>
          <li><i class="pi pi-bolt" /> Entrada e saída rápidas, até pelo celular</li>
          <li><i class="pi pi-calculator" /> Valor calculado pela sua tabela de preços</li>
        </ul>
      </div>
      <!-- Mini mapa decorativo -->
      <div class="mini-mapa">
        <span v-for="n in 15" :key="n" :class="['mini-vaga', n % 4 === 0 ? 'ocupada' : n === 7 ? 'manutencao' : '']" />
      </div>
    </section>

    <!-- Formulário -->
    <section class="lado-form">
      <BotaoTema class="botao-tema" />
      <div class="form-caixa">
        <div class="marca marca-mobile">
          <span class="marca-icone"><i class="pi pi-car" aria-hidden="true" /></span>
          <span class="marca-nome">Vaga Certa</span>
        </div>
        <h1>Entrar</h1>
        <p class="texto-suave subtitulo">Acesse com seu email e senha.</p>

        <form class="formulario" novalidate @submit.prevent="entrar">
          <Message v-if="sessaoExpirou && !erro" severity="warn" :closable="false">
            Sua sessão expirou. Entre novamente.
          </Message>
          <Message v-if="erro" severity="error" :closable="false">{{ erro }}</Message>

          <div class="campo">
            <label for="email">Email</label>
            <InputText
              id="email"
              v-model="email"
              type="email"
              autocomplete="username"
              placeholder="voce@empresa.com"
              autofocus
              fluid
              size="large"
            />
          </div>

          <div class="campo">
            <label for="senha">Senha</label>
            <Password
              v-model="senha"
              input-id="senha"
              :feedback="false"
              toggle-mask
              autocomplete="current-password"
              fluid
              size="large"
            />
          </div>

          <Button type="submit" label="Entrar" icon="pi pi-arrow-right" icon-pos="right" :loading="carregando" fluid size="large" />
        </form>
      </div>
    </section>
  </div>
</template>

<style scoped>
.tela {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
}

/* ---------- Vitrine (lado escuro) ---------- */
.vitrine {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 2rem;
  padding: 2.5rem 3rem;
  color: #e2e8f0;
  background:
    radial-gradient(60rem 40rem at 110% -10%, rgb(16 185 129 / 0.35), transparent 60%),
    radial-gradient(40rem 30rem at -20% 110%, rgb(14 165 233 / 0.18), transparent 60%),
    #0b1222;
}
.vitrine-texto h2 {
  font-size: clamp(2rem, 3.2vw, 2.75rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: #ffffff;
}
.vitrine-texto p {
  max-width: 28rem;
  margin: 1rem 0 1.5rem;
  color: #94a3b8;
  font-size: 1.05rem;
}
.vitrine-texto ul {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.vitrine-texto li {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.vitrine-texto li i {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: 8px;
  background: rgb(16 185 129 / 0.15);
  color: #6ee7b7;
}
.mini-mapa {
  display: grid;
  grid-template-columns: repeat(5, 3.25rem);
  gap: 0.5rem;
  opacity: 0.9;
}
.mini-vaga {
  height: 2.25rem;
  border-radius: 7px;
  border: 1.5px solid rgb(34 197 94 / 0.55);
  background: rgb(34 197 94 / 0.12);
}
.mini-vaga.ocupada {
  border-color: rgb(239 68 68 / 0.6);
  background: rgb(239 68 68 / 0.18);
}
.mini-vaga.manutencao {
  border-style: dashed;
  border-color: rgb(245 158 11 / 0.6);
  background: rgb(245 158 11 / 0.12);
}

/* ---------- Formulário ---------- */
.lado-form {
  position: relative;
  display: grid;
  place-items: center;
  padding: 2rem 1.5rem;
  background: var(--vc-cartao);
}
.botao-tema {
  position: absolute;
  top: 1rem;
  right: 1rem;
}
.form-caixa {
  width: 100%;
  max-width: 23rem;
}
.form-caixa h1 {
  font-size: 1.75rem;
  font-weight: 700;
}
.subtitulo {
  margin: 0.375rem 0 1.75rem;
}
.formulario {
  display: flex;
  flex-direction: column;
  gap: 1.125rem;
}
.campo {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}
.campo label {
  font-weight: 500;
  font-size: 0.9rem;
}

.marca {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.marca-icone {
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 11px;
  background: linear-gradient(135deg, #34d399, #059669);
  color: #ffffff;
  box-shadow: 0 6px 16px rgb(16 185 129 / 0.35);
}
.marca-nome {
  font-size: 1.3rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: #ffffff;
}
.marca-mobile {
  display: none;
  margin-bottom: 2rem;
}
.marca-mobile .marca-nome {
  color: var(--vc-texto);
}

@media (max-width: 900px) {
  .tela {
    grid-template-columns: 1fr;
  }
  .vitrine {
    display: none;
  }
  .marca-mobile {
    display: flex;
  }
}
</style>
