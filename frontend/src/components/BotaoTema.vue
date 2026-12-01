<script setup lang="ts">
import Button from 'primevue/button'
import { computed } from 'vue'
import { useTema } from '../composables/useTema'

defineProps<{ claroNoEscuro?: boolean }>()

const { escuro, alternar } = useTema()
const rotulo = computed(() => (escuro.value ? 'Usar tema claro' : 'Usar tema escuro'))
</script>

<template>
  <Button
    :icon="escuro ? 'pi pi-sun' : 'pi pi-moon'"
    text
    rounded
    severity="secondary"
    :class="{ 'botao-tema-claro': claroNoEscuro }"
    :aria-label="rotulo"
    :title="rotulo"
    @click="alternar"
  />
</template>

<style scoped>
.botao-tema-claro {
  color: var(--vc-lateral-texto) !important;
}
.botao-tema-claro:hover {
  background: var(--vc-lateral-hover) !important;
}
</style>
