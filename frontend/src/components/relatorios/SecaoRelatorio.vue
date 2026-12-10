<script setup lang="ts">
import Button from 'primevue/button'
import { baixarCsv, type TabelaCsv } from '../../utils/csv'

/** Bloco de um relatório: título, descrição opcional e botão de exportar CSV. */
const props = defineProps<{
  titulo: string
  descricao?: string | undefined
  /** Monta a tabela exportada; sem isso, não mostra o botão. */
  csv?: (() => TabelaCsv) | undefined
  /** Nome do arquivo (sem .csv). */
  arquivo?: string | undefined
}>()

function exportar() {
  if (props.csv) baixarCsv(props.arquivo ?? props.titulo, props.csv())
}
</script>

<template>
  <section class="secao-relatorio">
    <header class="cabecalho">
      <div>
        <h2>{{ titulo }}</h2>
        <p v-if="descricao" class="texto-suave descricao">{{ descricao }}</p>
      </div>
      <Button
        v-if="csv"
        icon="pi pi-download"
        label="CSV"
        size="small"
        severity="secondary"
        text
        class="nao-imprimir"
        :title="`Exportar “${titulo}” para planilha`"
        @click="exportar"
      />
    </header>
    <slot />
  </section>
</template>

<style scoped>
.secao-relatorio {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  min-width: 0;
  padding: 1rem 1.125rem;
  border-radius: var(--vc-raio);
  background: var(--vc-cartao);
  border: 1px solid var(--vc-borda);
  box-shadow: var(--vc-sombra);
  break-inside: avoid;
}
.cabecalho {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.75rem;
}
h2 {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}
.descricao {
  margin: 0.15rem 0 0;
  font-size: 0.8125rem;
}
@media (max-width: 768px) {
  .secao-relatorio {
    padding: 0.75rem;
  }
}
</style>
