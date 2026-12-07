<script setup lang="ts">
import Button from 'primevue/button'
import Drawer from 'primevue/drawer'
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BotaoTema from '../components/BotaoTema.vue'
import { useAuthStore } from '../stores/auth'
import { NOMES_PAPEL } from '../utils/formatacao'
import MenuLateral from './MenuLateral.vue'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const menuAberto = ref(false)

/** "Maria Souza" → "MS" */
const iniciais = computed(() =>
  (auth.usuario?.nome ?? '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase())
    .join(''),
)

async function sair() {
  menuAberto.value = false
  auth.logout()
  await router.push({ name: 'login' })
}
</script>

<template>
  <div class="app">
    <!-- Computador: menu lateral fixo -->
    <aside class="lateral">
      <div class="marca">
        <span class="marca-icone"><i class="pi pi-car" aria-hidden="true" /></span>
        <span class="marca-nome">Vaga Certa</span>
      </div>
      <MenuLateral class="lateral-menu" />
      <div v-if="auth.usuario" class="usuario">
        <span class="avatar" aria-hidden="true">{{ iniciais }}</span>
        <span class="usuario-dados">
          <span class="usuario-nome">{{ auth.usuario.nome }}</span>
          <span class="usuario-papel">{{ NOMES_PAPEL[auth.usuario.papel] }}</span>
        </span>
        <Button
          icon="pi pi-sign-out"
          text
          rounded
          class="botao-claro"
          aria-label="Sair"
          title="Sair"
          @click="sair"
        />
      </div>
    </aside>

    <!-- Celular: o mesmo menu numa gaveta -->
    <Drawer v-model:visible="menuAberto" class="gaveta-menu" :show-close-icon="false">
      <template #container="{ closeCallback }">
        <div class="gaveta-conteudo">
          <div class="marca">
            <span class="marca-icone"><i class="pi pi-car" aria-hidden="true" /></span>
            <span class="marca-nome">Vaga Certa</span>
            <Button
              icon="pi pi-times"
              text
              rounded
              class="botao-claro fechar"
              aria-label="Fechar menu"
              @click="closeCallback"
            />
          </div>
          <MenuLateral class="lateral-menu" @navegou="menuAberto = false" />
          <div v-if="auth.usuario" class="usuario">
            <span class="avatar" aria-hidden="true">{{ iniciais }}</span>
            <span class="usuario-dados">
              <span class="usuario-nome">{{ auth.usuario.nome }}</span>
              <span class="usuario-papel">{{ NOMES_PAPEL[auth.usuario.papel] }}</span>
            </span>
            <Button icon="pi pi-sign-out" text rounded class="botao-claro" aria-label="Sair" @click="sair" />
          </div>
        </div>
      </template>
    </Drawer>

    <div class="principal">
      <header class="topo">
        <Button
          class="botao-menu"
          icon="pi pi-bars"
          text
          rounded
          severity="secondary"
          aria-label="Abrir menu"
          @click="menuAberto = true"
        />
        <h1 class="titulo">{{ route.meta.titulo }}</h1>
        <BotaoTema />
      </header>

      <main class="conteudo">
        <RouterView :key="route.path" />
      </main>
    </div>
  </div>
</template>

<style scoped>
.app {
  display: flex;
  min-height: 100vh;
}

/* ---------- Menu lateral ---------- */
.lateral {
  width: 16.5rem;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: var(--vc-lateral-fundo);
  border-right: 1px solid var(--vc-lateral-borda);
  padding: 1.25rem 0.875rem;
  position: sticky;
  top: 0;
  height: 100vh;
  overflow-y: auto;
}
.lateral-menu {
  flex: 1;
}

.conteudo {
  flex: 1;
  padding: 1.75rem 2rem 2.5rem;
  max-width: 96rem;
  width: 100%;
}

/* ---------- Área principal ---------- */
.principal {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.topo {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.875rem 2rem;
  background: var(--vc-cartao);
  border-bottom: 1px solid var(--vc-borda);
  position: sticky;
  top: 0;
  z-index: 10;
}
.titulo {
  font-size: 1.25rem;
  font-weight: 600;
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.botao-menu {
  display: none;
}

/* ---------- Celular ---------- */
@media (max-width: 768px) {
  .lateral {
    display: none;
  }
  .botao-menu {
    display: inline-flex;
  }
  .topo {
    padding: 0.625rem 0.75rem;
  }
  .titulo {
    font-size: 1.125rem;
  }
  .conteudo {
    padding: 1rem 0.875rem 2rem;
  }
}
</style>

<!-- A gaveta é renderizada fora do componente (no <body>), por isso estes estilos não são "scoped". -->
<style>
.marca {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0 0.5rem 1.5rem;
}
.marca-icone {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: var(--vc-raio-sm);
  background: var(--p-primary-color);
  color: var(--p-primary-contrast-color);
}
.marca-nome {
  font-size: 1.15rem;
  font-weight: 600;
  color: var(--vc-texto);
}
.usuario {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  margin-top: 1rem;
  padding: 0.75rem 0.5rem 0;
  border-top: 1px solid var(--vc-lateral-borda);
}
.avatar {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--vc-hover);
  border: 1px solid var(--vc-borda);
  color: var(--vc-texto);
  font-weight: 600;
  font-size: 0.85rem;
}
.usuario-dados {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}
.usuario-nome {
  color: var(--vc-texto);
  font-weight: 600;
  font-size: 0.9rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.usuario-papel {
  color: var(--vc-lateral-texto-suave);
  font-size: 0.775rem;
}
.botao-claro.p-button {
  color: var(--vc-texto-suave);
}
.botao-claro.p-button:not(:disabled):hover {
  background: var(--vc-lateral-hover);
  color: var(--vc-texto);
}

.gaveta-menu.p-drawer {
  width: 17.5rem;
  background: var(--vc-lateral-fundo);
  border-right: 1px solid var(--vc-lateral-borda);
}
.gaveta-conteudo {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 1.25rem 0.875rem;
  overflow-y: auto;
}
.gaveta-conteudo .lateral-menu {
  flex: 1;
}
.gaveta-conteudo .fechar {
  margin-left: auto;
}
</style>
