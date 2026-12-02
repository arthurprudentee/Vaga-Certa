<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import DatePicker from 'primevue/datepicker'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Paginator from 'primevue/paginator'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import { computed, ref, watch } from 'vue'
import DialogoSaida from '../components/operacao/DialogoSaida.vue'
import { minutosDesde, useAgora, useTelaPequena } from '../composables/uteis'
import { useListaPaginada } from '../composables/useListaPaginada'
import { historicoApi } from '../services/recursos'
import type { RegistroDetalhado, StatusRegistro } from '../types'
import { normalizarPlaca } from '../utils/documentos'
import {
  formatarDataHora,
  formatarDuracao,
  formatarMoeda,
  formatarPlaca,
} from '../utils/formatacao'
import { NOMES_TIPO } from '../utils/rotulos'
import IconeVeiculo from '../components/IconeVeiculo.vue'

const telaPequena = useTelaPequena()
const agora = useAgora()

const STATUS: Record<StatusRegistro, { rotulo: string; cor: 'info' | 'success' | 'secondary' }> = {
  em_aberto: { rotulo: 'Estacionado', cor: 'info' },
  finalizado: { rotulo: 'Finalizado', cor: 'success' },
  cancelado: { rotulo: 'Cancelado', cor: 'secondary' },
}
const opcoesStatus = [
  { label: 'Todos os status', value: null },
  ...(Object.keys(STATUS) as StatusRegistro[]).map((s) => ({ label: STATUS[s].rotulo, value: s })),
]

const status = ref<StatusRegistro | null>(null)
/** [início, fim] escolhidos no calendário (fim pode faltar enquanto a pessoa escolhe). */
const periodo = ref<(Date | null)[] | null>(null)
const registroParaSaida = ref<RegistroDetalhado | null>(null)

function intervaloDoPeriodo(): { de?: string; ate?: string } {
  const [inicio, fim] = periodo.value ?? []
  if (!inicio) return {}
  const de = new Date(inicio)
  de.setHours(0, 0, 0, 0)
  const ate = new Date(fim ?? inicio)
  ate.setHours(23, 59, 59, 999)
  return { de: de.toISOString(), ate: ate.toISOString() }
}

const lista = useListaPaginada((p) =>
  historicoApi.listar({
    pagina: p.pagina,
    porPagina: p.porPagina,
    ...(p.busca && { placa: normalizarPlaca(p.busca) }),
    ...(status.value && { status: status.value }),
    ...intervaloDoPeriodo(),
  }),
)
const { itens, total, pagina, porPagina, busca, carregando, erro } = lista

// Status e período recarregam na hora (a placa já espera parar de digitar).
watch(status, () => lista.irParaPagina(1))
watch(periodo, (valor) => {
  // Durante a escolha do intervalo o calendário manda [início, null]; espera o fim.
  if (valor && valor[0] && !valor[1]) return
  lista.irParaPagina(1)
})

const temFiltro = computed(() => !!(busca.value || status.value || periodo.value))
function limparFiltros() {
  busca.value = ''
  status.value = null
  periodo.value = null
}

const totalCobradoNaPagina = computed(() =>
  itens.value.reduce((soma, r) => soma + (r.valorCobrado ?? 0), 0),
)

function permanencia(r: RegistroDetalhado): string {
  const fim = r.saida ? new Date(r.saida).getTime() : agora.value
  return formatarDuracao(minutosDesde(r.entrada, fim))
}
</script>

<template>
  <div class="tela">
    <div class="filtros">
      <IconField class="filtro-placa">
        <InputIcon class="pi pi-search" />
        <InputText v-model="busca" placeholder="Placa" fluid />
      </IconField>
      <Select
        v-model="status"
        :options="opcoesStatus"
        option-label="label"
        option-value="value"
        placeholder="Todos os status"
        class="filtro-status"
        aria-label="Filtrar por status"
      />
      <DatePicker
        v-model="periodo"
        selection-mode="range"
        :manual-input="false"
        date-format="dd/mm/yy"
        placeholder="Período"
        show-icon
        show-button-bar
        :max-date="new Date()"
        class="filtro-periodo"
        aria-label="Filtrar por período"
      />
      <Button
        v-if="temFiltro"
        label="Limpar filtros"
        icon="pi pi-filter-slash"
        severity="secondary"
        text
        @click="limparFiltros"
      />
    </div>

    <Message v-if="erro" severity="error" :closable="false">{{ erro }}</Message>

    <!-- Celular: cartões -->
    <div v-if="telaPequena" class="cartoes">
      <p v-if="!carregando && itens.length === 0" class="texto-suave vazio">Nenhum registro encontrado.</p>
      <div v-for="r in itens" :key="r.id" class="cartao" :class="r.status">
        <span class="cartao-topo">
          <strong class="placa-veiculo">{{ formatarPlaca(r.veiculo.placa) }}</strong>
          <Tag :value="STATUS[r.status].rotulo" :severity="STATUS[r.status].cor" />
        </span>
        <span class="texto-suave">{{ r.cliente.nome }} · vaga {{ r.vaga.numero }}</span>
        <span>{{ formatarDataHora(r.entrada) }} · {{ permanencia(r) }}</span>
        <span class="cartao-rodape">
          <strong v-if="r.valorCobrado !== undefined">{{ formatarMoeda(r.valorCobrado) }}</strong>
          <Button v-if="r.status === 'em_aberto'" label="Saída" icon="pi pi-sign-out" size="small" @click="registroParaSaida = r" />
        </span>
      </div>
    </div>

    <!-- Computador: tabela -->
    <DataTable v-else :value="itens" :loading="carregando" data-key="id" striped-rows size="small">
      <template #empty>Nenhum registro encontrado.</template>
      <Column header="Entrada">
        <template #body="{ data }">{{ formatarDataHora((data as RegistroDetalhado).entrada) }}</template>
      </Column>
      <Column header="Saída">
        <template #body="{ data }">
          {{ (data as RegistroDetalhado).saida ? formatarDataHora((data as RegistroDetalhado).saida!) : '—' }}
        </template>
      </Column>
      <Column header="Placa">
        <template #body="{ data }">
          <strong class="placa-veiculo">{{ formatarPlaca((data as RegistroDetalhado).veiculo.placa) }}</strong>
          <small class="texto-suave tipo"><IconeVeiculo :tipo="(data as RegistroDetalhado).veiculo.tipo" class="icone-tipo" />{{ NOMES_TIPO[(data as RegistroDetalhado).veiculo.tipo] }}</small>
        </template>
      </Column>
      <Column field="cliente.nome" header="Cliente" />
      <Column field="vaga.numero" header="Vaga" />
      <Column header="Permanência">
        <template #body="{ data }">{{ permanencia(data as RegistroDetalhado) }}</template>
      </Column>
      <Column header="Valor" class="coluna-valor">
        <template #body="{ data }">
          {{ (data as RegistroDetalhado).valorCobrado !== undefined ? formatarMoeda((data as RegistroDetalhado).valorCobrado!) : '—' }}
        </template>
      </Column>
      <Column header="Status">
        <template #body="{ data }">
          <Tag
            :value="STATUS[(data as RegistroDetalhado).status].rotulo"
            :severity="STATUS[(data as RegistroDetalhado).status].cor"
          />
        </template>
      </Column>
      <Column style="width: 1%">
        <template #body="{ data }">
          <Button
            v-if="(data as RegistroDetalhado).status === 'em_aberto'"
            label="Saída"
            icon="pi pi-sign-out"
            size="small"
            text
            @click="registroParaSaida = data as RegistroDetalhado"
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
    <p class="texto-suave rodape">
      {{ total }} registro(s)
      <template v-if="itens.length"> · cobrado nesta página: <strong>{{ formatarMoeda(totalCobradoNaPagina) }}</strong></template>
    </p>

    <DialogoSaida v-model:registro="registroParaSaida" @concluido="lista.carregar" />
  </div>
</template>

<style scoped>
.tela {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.filtros {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
}
.filtro-placa {
  width: 12rem;
}
.filtro-status {
  width: 12rem;
}
.filtro-periodo {
  width: 16rem;
}
.tipo {
  margin-left: 0.375rem;
}
:deep(.coluna-valor) {
  text-align: right;
  white-space: nowrap;
}
.cartoes {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.cartao {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.875rem 1rem;
  border: 1px solid var(--vc-borda);
  border-left-width: 4px;
  border-radius: var(--vc-raio-sm);
  background: var(--vc-cartao);
  box-shadow: var(--vc-sombra);
}
.cartao.em_aberto {
  border-left-color: var(--vc-info);
}
.cartao.finalizado {
  border-left-color: var(--vc-livre);
}
.cartao.cancelado {
  border-left-color: var(--vc-texto-suave);
}
.cartao-topo,
.cartao-rodape {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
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
  .filtro-placa,
  .filtro-status,
  .filtro-periodo {
    width: 100%;
  }
}
</style>
