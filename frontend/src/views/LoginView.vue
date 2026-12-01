<script setup lang="ts">
import Button from 'primevue/button'
import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Password from 'primevue/password'
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { mensagemDeErro } from '../services/api'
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
    <Card class="cartao">
      <template #title>
        <div class="marca">
          <i class="pi pi-car" aria-hidden="true" />
          <span>Vaga Certa</span>
        </div>
        <p class="subtitulo texto-suave">Gestão de estacionamento</p>
      </template>

      <template #content>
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

          <Button type="submit" label="Entrar" icon="pi pi-sign-in" :loading="carregando" fluid />
        </form>
      </template>
    </Card>
  </div>
</template>

<style scoped>
.tela {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 1rem;
  background: linear-gradient(160deg, var(--p-primary-50), var(--p-surface-100));
}
.cartao {
  width: 100%;
  max-width: 24rem;
}
.marca {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.625rem;
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--p-primary-color);
}
.subtitulo {
  text-align: center;
  font-size: 0.95rem;
  font-weight: 400;
  margin: 0.25rem 0 0;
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
}
</style>
