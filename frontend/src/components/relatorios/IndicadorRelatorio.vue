<script setup lang="ts">
/** Número de destaque de um relatório. `valor` nulo = carregando. */
defineProps<{
  rotulo: string
  valor: string | null
  detalhe?: string | undefined
  destaque?: boolean
}>()
</script>

<template>
  <div class="indicador" :class="{ destaque }">
    <span class="rotulo">{{ rotulo }}</span>
    <span v-if="valor === null" class="carregando" aria-hidden="true" />
    <strong v-else class="valor">{{ valor }}</strong>
    <small v-if="(detalhe || $slots.detalhe) && valor !== null" class="texto-suave detalhe"><slot name="detalhe">{{ detalhe }}</slot></small>
  </div>
</template>

<style scoped>
.indicador {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 1rem 1.125rem;
  border-radius: var(--vc-raio);
  background: var(--vc-cartao);
  border: 1px solid var(--vc-borda);
  box-shadow: var(--vc-sombra);
  min-width: 0;
}
.indicador.destaque {
  border-left: 4px solid var(--p-primary-color);
}
.indicador.destaque .valor {
  color: var(--p-primary-color);
}
.rotulo {
  font-size: 0.85rem;
  color: var(--vc-texto-suave);
}
.valor {
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
.detalhe {
  font-size: 0.8rem;
}
.carregando {
  display: block;
  width: 7rem;
  height: 2.25rem;
  border-radius: var(--vc-raio-sm);
  background: var(--vc-hover);
}
@media (max-width: 768px) {
  .indicador {
    padding: 0.75rem;
  }
  .valor {
    font-size: 1.3rem;
  }
}
</style>
