<script setup lang="ts">
import Button from 'primevue/button'
import Drawer from 'primevue/drawer'
import Tag from 'primevue/tag'
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { NOMES_PAPEL } from '../utils/formatacao'
import MenuLateral from './MenuLateral.vue'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const menuAberto = ref(false)

async function sair() {
  auth.logout()
  await router.push({ name: 'login' })
}
</script>

<template>
  <div class="app">
    <!-- Computador: menu fixo à esquerda -->
    <aside class="lateral">
      <div class="marca">
        <i class="pi pi-car" aria-hidden="true" />
        <span>Vaga Certa</span>
      </div>
      <MenuLateral />
    </aside>

    <!-- Celular: menu em gaveta -->
    <Drawer v-model:visible="menuAberto" header="Vaga Certa" class="gaveta">
      <MenuLateral @navegou="menuAberto = false" />
    </Drawer>

    <div class="principal">
      <header class="topo">
        <Button
          class="botao-menu"
          icon="pi pi-bars"
          text
          rounded
          aria-label="Abrir menu"
          @click="menuAberto = true"
        />
        <h1 class="titulo">{{ route.meta.titulo }}</h1>

        <div v-if="auth.usuario" class="usuario">
          <div class="usuario-dados">
            <span class="usuario-nome">{{ auth.usuario.nome }}</span>
            <Tag
              :value="NOMES_PAPEL[auth.usuario.papel]"
              :severity="auth.ehAdmin ? 'info' : 'secondary'"
            />
          </div>
          <Button
            icon="pi pi-sign-out"
            text
            rounded
            severity="secondary"
            aria-label="Sair"
            title="Sair"
            @click="sair"
          />
        </div>
      </header>

      <main class="conteudo">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<style scoped>
.app {
  display: flex;
  min-height: 100vh;
}

.lateral {
  width: 16rem;
  flex-shrink: 0;
  background: var(--p-surface-0);
  border-right: 1px solid var(--p-surface-200);
  padding: 1.25rem 1rem;
  position: sticky;
  top: 0;
  height: 100vh;
  overflow-y: auto;
}

.marca {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--p-primary-color);
  padding: 0 0.75rem 1.5rem;
}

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
  padding: 0.75rem 1.5rem;
  background: var(--p-surface-0);
  border-bottom: 1px solid var(--p-surface-200);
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

.usuario {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.usuario-dados {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.usuario-nome {
  font-weight: 500;
}

.conteudo {
  flex: 1;
  padding: 1.5rem;
}

.botao-menu {
  display: none;
}

/* ---------- Celular / tela estreita ---------- */
@media (max-width: 768px) {
  .lateral {
    display: none;
  }
  .botao-menu {
    display: inline-flex;
  }
  .topo {
    padding: 0.5rem 0.75rem;
  }
  .titulo {
    font-size: 1.05rem;
  }
  .usuario-nome {
    display: none;
  }
  .conteudo {
    padding: 1rem;
  }
}
</style>
