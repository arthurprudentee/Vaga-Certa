<script setup lang="ts">
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Message from 'primevue/message'
import SelectButton from 'primevue/selectbutton'
import { computed, watch } from 'vue'
import { MAXIMO_DIAS_RELATORIO } from '../../composables/useRelatorio'
import { atalhoDosDias, ATALHOS_PERIODO, diasDoAtalho, type AtalhoPeriodo } from '../../utils/periodo'

/** Data inicial e final (dias inteiros) com atalhos, atualizar e imprimir. */
const inicio = defineModel<Date | null>('inicio', { required: true })
const fim = defineModel<Date | null>('fim', { required: true })
defineProps<{ longoDemais: boolean; carregando: boolean; descricao: string }>()
const emit = defineEmits<{ atualizar: [] }>()

// Data inicial depois da final (ou o contrário): a outra acompanha.
watch(inicio, (d) => {
  if (d && fim.value && d > fim.value) fim.value = d
})
watch(fim, (d) => {
  if (d && inicio.value && d < inicio.value) inicio.value = d
})

const atalhoAtual = computed(() => atalhoDosDias(inicio.value, fim.value))

function usarAtalho(atalho: AtalhoPeriodo) {
  const dias = diasDoAtalho(atalho)
  inicio.value = dias.inicio
  fim.value = dias.fim
}

const imprimir = () => window.print()
</script>

<template>
  <div class="filtro-periodo nao-imprimir">
    <div class="campo-data">
      <label for="rel-inicio">Data inicial</label>
      <DatePicker
        v-model="inicio"
        input-id="rel-inicio"
        date-format="dd/mm/yy"
        show-icon
        :max-date="fim ?? new Date()"
        class="filtro-data"
      />
    </div>
    <div class="campo-data">
      <label for="rel-fim">Data final</label>
      <DatePicker
        v-model="fim"
        input-id="rel-fim"
        date-format="dd/mm/yy"
        show-icon
        :min-date="inicio ?? undefined"
        :max-date="new Date()"
        class="filtro-data"
      />
    </div>
    <SelectButton
      :model-value="atalhoAtual"
      :options="ATALHOS_PERIODO"
      option-label="rotulo"
      option-value="valor"
      :allow-empty="false"
      class="atalhos"
      aria-label="Períodos prontos"
      @update:model-value="usarAtalho"
    />
    <span class="acoes">
      <Button
        icon="pi pi-refresh"
        severity="secondary"
        text
        aria-label="Atualizar"
        title="Atualizar"
        :loading="carregando"
        @click="emit('atualizar')"
      />
      <Button icon="pi pi-print" label="Imprimir" severity="secondary" outlined @click="imprimir" />
    </span>
  </div>
  <p class="so-impressao periodo-impresso">Período: {{ descricao }}</p>

  <Message v-if="!inicio || !fim" severity="info" :closable="false">Escolha a data inicial e a data final.</Message>
  <Message v-else-if="longoDemais" severity="warn" :closable="false">
    O período pode ter no máximo {{ MAXIMO_DIAS_RELATORIO }} dias. Diminua o intervalo.
  </Message>
</template>

<style scoped>
.filtro-periodo {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: flex-end;
}
.campo-data {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}
.campo-data label {
  font-size: 0.8125rem;
  color: var(--vc-texto-suave);
}
.filtro-data {
  width: 11rem;
}
.atalhos {
  flex-wrap: wrap;
}
.acoes {
  display: flex;
  gap: 0.5rem;
  margin-left: auto;
}
.periodo-impresso {
  margin: 0;
  font-weight: 600;
}
@media (max-width: 768px) {
  .campo-data {
    flex: 1 1 8rem;
  }
  .filtro-data {
    width: 100%;
  }
  .atalhos {
    flex: 1 1 100%;
    min-width: 0;
    overflow-x: auto;
    flex-wrap: nowrap;
  }
  .atalhos :deep(.p-togglebutton) {
    flex: 0 0 auto;
    white-space: nowrap;
  }
  .acoes {
    margin-left: 0;
  }
}
</style>
