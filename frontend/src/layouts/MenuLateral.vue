<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { MENU } from './menu'

defineEmits<{ navegou: [] }>()

const router = useRouter()
const route = useRoute()

/** Item ativo também nas subpáginas (ex.: /clientes/123 mantém "Clientes" marcado). */
function estaAtivo(nomeRota: string): boolean {
  const caminho = router.resolve({ name: nomeRota }).path
  return route.path === caminho || (caminho !== '/' && route.path.startsWith(`${caminho}/`))
}
const auth = useAuthStore()

/** Esconde itens (e grupos vazios) que o papel do usuário não pode acessar. */
const grupos = computed(() =>
  MENU.map((grupo) => ({
    ...grupo,
    itens: grupo.itens.filter((item) => {
      const papeis = router.resolve({ name: item.rota }).meta.papeis
      const papel = auth.usuario?.papel
      return !papeis || (papel !== undefined && papeis.includes(papel))
    }),
  })).filter((grupo) => grupo.itens.length > 0),
)
</script>

<template>
  <nav class="menu" aria-label="Menu principal">
    <div v-for="grupo in grupos" :key="grupo.titulo" class="grupo">
      <span class="grupo-titulo">{{ grupo.titulo }}</span>
      <RouterLink
        v-for="item in grupo.itens"
        :key="item.rota"
        :to="{ name: item.rota }"
        class="item"
        :class="{ ativo: estaAtivo(item.rota) }"
        @click="$emit('navegou')"
      >
        <i :class="item.icone" aria-hidden="true" />
        <span>{{ item.rotulo }}</span>
      </RouterLink>
    </div>
  </nav>
</template>

<style scoped>
/* Menu lateral e gaveta: cores vêm dos tokens --vc-lateral-* (global.css). */
.menu {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.grupo {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
}
.grupo-titulo {
  font-size: 0.7rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--vc-lateral-texto-suave);
  padding: 0 0.75rem 0.375rem;
}
.item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.575rem 0.75rem;
  border-radius: var(--vc-raio-sm);
  color: var(--vc-lateral-texto);
  text-decoration: none;
  font-weight: 500;
  font-size: 0.925rem;
  transition:
    background-color 0.15s,
    color 0.15s;
}
.item:hover {
  background: var(--vc-lateral-hover);
}
.item:focus-visible {
  outline: 2px solid var(--vc-lateral-ativo-texto);
  outline-offset: 1px;
}
.item.ativo {
  background: var(--vc-lateral-ativo-fundo);
  color: var(--vc-lateral-ativo-texto);
  font-weight: 600;
}
.item i {
  font-size: 1rem;
  width: 1.25rem;
  text-align: center;
}
</style>
