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
    <BotaoTema class="botao-tema" />
    <div class="form-caixa">
      <div class="marca">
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
          />
        </div>

        <Button type="submit" label="Entrar" :loading="carregando" fluid />
      </form>
    </div>
  </div>
</template>

<style scoped>
.tela {
  position: relative;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 2rem 1rem;
  background: var(--vc-fundo);
}
.botao-tema {
  position: absolute;
  top: 1rem;
  right: 1rem;
}
.form-caixa {
  width: 100%;
  max-width: 24rem;
  padding: 2rem;
  border: 1px solid var(--vc-borda);
  border-radius: var(--vc-raio);
  background: var(--vc-cartao);
}
.form-caixa h1 {
  font-size: 1.375rem;
}
.subtitulo {
  margin: 0.25rem 0 1.5rem;
}
.formulario {
  display: flex;
  flex-direction: column;
  gap: 1rem;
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
  gap: 0.625rem;
  margin-bottom: 1.5rem;
  padding: 0 0 1.25rem;
  border-bottom: 1px solid var(--vc-borda);
}
.marca-icone {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: var(--vc-raio-sm);
  background: var(--p-primary-color);
  color: var(--p-primary-contrast-color);
}
.marca-nome {
  font-size: 1.15rem;
  font-weight: 600;
}
@media (max-width: 480px) {
  .form-caixa {
    padding: 1.5rem 1.25rem;
  }
}
</style>
