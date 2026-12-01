<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Paginator from 'primevue/paginator'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import DialogoCliente from '../components/cadastros/DialogoCliente.vue'
import { useTelaPequena } from '../composables/uteis'
import { useListaPaginada } from '../composables/useListaPaginada'
import { clientesApi } from '../services/recursos'
import type { Cliente } from '../types'
import { formatarCpf, formatarTelefone } from '../utils/formatacao'

const router = useRouter()
const telaPequena = useTelaPequena()
const lista = useListaPaginada((p) => clientesApi.listar(p))
const { itens, total, pagina, porPagina, busca, carregando, erro } = lista
const novoAberto = ref(false)

const abrir = (c: Cliente) => router.push({ name: 'cliente-detalhe', params: { id: c.id } })
</script>

<template>
  <div class="tela">
    <div class="barra">
      <IconField class="busca">
        <InputIcon class="pi pi-search" />
        <InputText v-model="busca" placeholder="Buscar por nome, CPF ou telefone" fluid />
      </IconField>
      <Button label="Novo cliente" icon="pi pi-plus" @click="novoAberto = true" />
    </div>

    <Message v-if="erro" severity="error" :closable="false">{{ erro }}</Message>

    <!-- Celular: cartões -->
    <div v-if="telaPequena" class="cartoes">
      <p v-if="!carregando && itens.length === 0" class="texto-suave vazio">
        Nenhum cliente encontrado.
      </p>
      <button v-for="c in itens" :key="c.id" type="button" class="cartao" @click="abrir(c)">
        <strong>{{ c.nome }}</strong>
        <span class="texto-suave">{{ formatarCpf(c.cpf) }} · {{ formatarTelefone(c.telefone) }}</span>
      </button>
    </div>

    <!-- Computador: tabela -->
    <DataTable
      v-else
      :value="itens"
      :loading="carregando"
      data-key="id"
      striped-rows
      size="small"
      row-hover
      class="tabela-clicavel"
      @row-click="(e) => abrir(e.data as Cliente)"
    >
      <template #empty>Nenhum cliente encontrado.</template>
      <Column field="nome" header="Nome" />
      <Column header="CPF">
        <template #body="{ data }">{{ formatarCpf((data as Cliente).cpf) }}</template>
      </Column>
      <Column header="Telefone">
        <template #body="{ data }">{{ formatarTelefone((data as Cliente).telefone) }}</template>
      </Column>
      <Column header="Email">
        <template #body="{ data }">
          <span :class="{ 'texto-suave': !(data as Cliente).email }">{{ (data as Cliente).email ?? '—' }}</span>
        </template>
      </Column>
      <Column style="width: 1%">
        <template #body><i class="pi pi-chevron-right texto-suave" aria-hidden="true" /></template>
      </Column>
    </DataTable>

    <Paginator
      v-if="total > porPagina"
      :first="(pagina - 1) * porPagina"
      :rows="porPagina"
      :total-records="total"
      :template="telaPequena ? 'PrevPageLink CurrentPageReport NextPageLink' : undefined"
      current-page-report-template="{currentPage} de {totalPages}"
      @page="(e) => lista.irParaPagina(e.page + 1)"
    />
    <p class="texto-suave rodape">{{ total }} cliente(s)</p>

    <DialogoCliente v-model:visible="novoAberto" @salvo="(c) => abrir(c)" />
  </div>
</template>

<style scoped>
.tela {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.barra {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: space-between;
}
.busca {
  flex: 1;
  min-width: 14rem;
  max-width: 28rem;
}
.tabela-clicavel :deep(tbody tr) {
  cursor: pointer;
}
.cartoes {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.cartao {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  padding: 0.875rem 1rem;
  border: 1px solid var(--vc-borda);
  border-radius: var(--vc-raio-sm);
  background: var(--vc-cartao);
  box-shadow: var(--vc-sombra);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.vazio {
  text-align: center;
  padding: 2rem 0;
}
.rodape {
  margin: 0;
  font-size: 0.875rem;
}
@media (max-width: 768px) {
  .busca {
    max-width: none;
  }
  .barra > :deep(.p-button) {
    width: 100%;
  }
}
</style>
