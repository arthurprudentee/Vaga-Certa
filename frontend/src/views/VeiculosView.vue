<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Paginator from 'primevue/paginator'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import { ref } from 'vue'
import DialogoVeiculo from '../components/cadastros/DialogoVeiculo.vue'
import { useTelaPequena } from '../composables/uteis'
import { useListaPaginada } from '../composables/useListaPaginada'
import { mensagemDeErro } from '../services/api'
import { veiculosApi } from '../services/recursos'
import { useAuthStore } from '../stores/auth'
import type { VeiculoDetalhado } from '../types'
import { formatarPlaca } from '../utils/formatacao'
import { NOMES_TIPO } from '../utils/rotulos'
import IconeVeiculo from '../components/IconeVeiculo.vue'

const auth = useAuthStore()
const toast = useToast()
const confirm = useConfirm()
const telaPequena = useTelaPequena()

const lista = useListaPaginada((p) => veiculosApi.listar(p))
const { itens, total, pagina, porPagina, busca, carregando, erro } = lista

const dialogoAberto = ref(false)
const emEdicao = ref<VeiculoDetalhado | null>(null)

function novo() {
  emEdicao.value = null
  dialogoAberto.value = true
}
function editar(v: VeiculoDetalhado) {
  emEdicao.value = v
  dialogoAberto.value = true
}
function excluir(v: VeiculoDetalhado) {
  confirm.require({
    header: 'Excluir veículo?',
    message: `O veículo ${formatarPlaca(v.placa)} (${v.cliente.nome}) será excluído. Veículos com histórico de estacionamento não podem ser excluídos.`,
    icon: 'pi pi-trash',
    acceptProps: { label: 'Excluir', severity: 'danger' },
    rejectProps: { label: 'Voltar', severity: 'secondary', outlined: true },
    accept: async () => {
      try {
        await veiculosApi.remover(v.id)
        toast.add({ severity: 'success', summary: 'Veículo excluído', life: 3000 })
        await lista.carregar()
      } catch (e) {
        toast.add({ severity: 'error', summary: 'Não foi possível excluir', detail: mensagemDeErro(e), life: 6000 })
      }
    },
  })
}
</script>

<template>
  <div class="tela">
    <div class="barra">
      <IconField class="busca">
        <InputIcon class="pi pi-search" />
        <InputText v-model="busca" placeholder="Buscar por placa ou modelo" fluid />
      </IconField>
      <Button label="Novo veículo" icon="pi pi-plus" @click="novo" />
    </div>

    <Message v-if="erro" severity="error" :closable="false">{{ erro }}</Message>

    <!-- Celular: cartões -->
    <div v-if="telaPequena" class="cartoes">
      <p v-if="!carregando && itens.length === 0" class="texto-suave vazio">Nenhum veículo encontrado.</p>
      <div v-for="v in itens" :key="v.id" class="cartao">
        <div class="cartao-dados">
          <strong class="placa-veiculo">{{ formatarPlaca(v.placa) }}</strong>
          <span class="texto-suave">
            <IconeVeiculo :tipo="v.tipo" class="icone-tipo" />{{ NOMES_TIPO[v.tipo] }}<template v-if="v.modelo"> · {{ v.modelo }}</template>
          </span>
          <RouterLink :to="{ name: 'cliente-detalhe', params: { id: v.cliente.id } }">{{ v.cliente.nome }}</RouterLink>
        </div>
        <div class="acoes">
          <Button icon="pi pi-pencil" text rounded severity="secondary" :aria-label="`Editar ${v.placa}`" @click="editar(v)" />
          <Button v-if="auth.ehAdmin" icon="pi pi-trash" text rounded severity="danger" :aria-label="`Excluir ${v.placa}`" @click="excluir(v)" />
        </div>
      </div>
    </div>

    <!-- Computador: tabela -->
    <DataTable v-else :value="itens" :loading="carregando" data-key="id" striped-rows size="small">
      <template #empty>Nenhum veículo encontrado.</template>
      <Column header="Placa">
        <template #body="{ data }">
          <strong class="placa-veiculo">{{ formatarPlaca((data as VeiculoDetalhado).placa) }}</strong>
        </template>
      </Column>
      <Column header="Tipo">
        <template #body="{ data }"><IconeVeiculo :tipo="(data as VeiculoDetalhado).tipo" class="icone-tipo" />{{ NOMES_TIPO[(data as VeiculoDetalhado).tipo] }}</template>
      </Column>
      <Column header="Modelo">
        <template #body="{ data }">{{ (data as VeiculoDetalhado).modelo ?? '—' }}</template>
      </Column>
      <Column header="Cor">
        <template #body="{ data }">{{ (data as VeiculoDetalhado).cor ?? '—' }}</template>
      </Column>
      <Column header="Dono">
        <template #body="{ data }">
          <RouterLink :to="{ name: 'cliente-detalhe', params: { id: (data as VeiculoDetalhado).cliente.id } }">
            {{ (data as VeiculoDetalhado).cliente.nome }}
          </RouterLink>
        </template>
      </Column>
      <Column style="width: 1%; white-space: nowrap">
        <template #body="{ data }">
          <Button icon="pi pi-pencil" text rounded severity="secondary" :aria-label="`Editar ${(data as VeiculoDetalhado).placa}`" @click="editar(data as VeiculoDetalhado)" />
          <Button
            v-if="auth.ehAdmin"
            icon="pi pi-trash"
            text
            rounded
            severity="danger"
            :aria-label="`Excluir ${(data as VeiculoDetalhado).placa}`"
            @click="excluir(data as VeiculoDetalhado)"
          />
        </template>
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
    <p class="texto-suave rodape">{{ total }} veículo(s)</p>

    <DialogoVeiculo v-model:visible="dialogoAberto" :veiculo="emEdicao" @salvo="lista.carregar" />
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
a {
  color: var(--p-primary-color);
  text-decoration: none;
}
a:hover {
  text-decoration: underline;
}
.cartoes {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.cartao {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 0.5rem 0.75rem 1rem;
  border: 1px solid var(--vc-borda);
  border-radius: var(--vc-raio-sm);
  background: var(--vc-cartao);
  box-shadow: var(--vc-sombra);
}
.cartao-dados {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.acoes {
  display: flex;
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
