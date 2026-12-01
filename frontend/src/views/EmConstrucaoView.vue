<script setup lang="ts">
import Card from 'primevue/card'
import { useRoute } from 'vue-router'

// Página provisória: as telas reais chegam nas etapas 4B (operação), 4C (cadastros) e 4D (admin).
const route = useRoute()
</script>

<template>
  <Card>
    <template #content>
      <div class="vazio">
        <i class="pi pi-wrench" aria-hidden="true" />
        <h2>{{ route.meta.titulo }}</h2>
        <p class="texto-suave">Esta tela será construída nas próximas etapas.</p>
      </div>
    </template>
  </Card>
</template>

<style scoped>
.vazio {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 2rem 1rem;
  text-align: center;
}
.vazio i {
  font-size: 2rem;
  color: var(--p-text-muted-color);
}
.vazio h2 {
  font-size: 1.125rem;
}
</style>
