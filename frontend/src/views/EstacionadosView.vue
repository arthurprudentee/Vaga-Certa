<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import { computed, ref } from 'vue'
import DialogoEntrada from '../components/operacao/DialogoEntrada.vue'
import DialogoSaida from '../components/operacao/DialogoSaida.vue'
import { usePrecos } from '../composables/usePrecos'
import {
  useAgora,
  useAtualizacaoPeriodica,
  useTelaPequena,
} from '../composables/uteis'
import { mensagemDeErro } from '../services/api'
import { registrosApi } from '../services/recursos'
import type { RegistroDetalhado } from '../types'
import { normalizarPlaca } from '../utils/documentos'
import {
  formatarCronometro,
  formatarDataHora,
  formatarMoeda,
  formatarPlaca,
} from '../utils/formatacao'
import { NOMES_TIPO } from '../utils/rotulos'
import IconeVeiculo from '../components/IconeVeiculo.vue'

const agora = useAgora(1000)
const { carregarPrecos, valorDe } = usePrecos()

function cronometro(r: RegistroDetalhado): string {
  return formatarCronometro(agora.value - new Date(r.entrada).getTime())
}

/** "R$ 15,00", "Tolerância", "Mensalista" ou "—" (tabela de preços indisponível). */
function valorAgora(r: RegistroDetalhado): string {
  if (r.contratoId) return 'Mensalista'
  const valor = valorDe(r, agora.value)
  if (valor === null) return '—'
  return valor === 0 ? 'Tolerância' : formatarMoeda(valor)
}

const telaPequena = useTelaPequena()

const registros = ref<RegistroDetalhado[]>([])
const carregando = ref(true)
const erro = ref('')
const busca = ref('')
const entradaAberta = ref(false)
const registroParaSaida = ref<RegistroDetalhado | null>(null)

/** Filtra por placa, cliente ou vaga; mais antigos primeiro (quem está há mais tempo). */
const filtrados = computed(() => {
  const termo = busca.value.trim().toLowerCase()
  const placa = normalizarPlaca(busca.value)
  return registros.value
    .filter(
      (r) =>
        !termo ||
        r.veiculo.placa.includes(placa) ||
        r.cliente.nome.toLowerCase().includes(termo) ||
        r.vaga.numero.toLowerCase().includes(termo),
    )
    .sort((a, b) => a.entrada.localeCompare(b.entrada))
})

/** Quanto os veículos listados pagariam se todos saíssem agora. */
const totalAgora = computed(() =>
  filtrados.value.reduce((soma, r) => soma + (valorDe(r, agora.value) ?? 0), 0),
)

async function carregar() {
  try {
    const [abertos] = await Promise.all([registrosApi.emAberto(), carregarPrecos()])
    registros.value = abertos
    erro.value = ''
  } catch (e) {
    erro.value = mensagemDeErro(e)
  } finally {
    carregando.value = false
  }
}

useAtualizacaoPeriodica(carregar, 30_000)
</script>

<template>
  <div class="tela">
    <div class="barra">
      <IconField class="busca">
        <InputIcon class="pi pi-search" />
        <InputText v-model="busca" placeholder="Buscar placa, cliente ou vaga" fluid />
      </IconField>
      <Button label="Registrar entrada" icon="pi pi-plus" @click="entradaAberta = true" />
    </div>

    <Message v-if="erro" severity="error" :closable="false">{{ erro }}</Message>

    <p class="texto-suave">
      {{ filtrados.length }} veículo(s) estacionado(s){{ busca ? ' encontrados' : '' }}
      <template v-if="filtrados.length">
        · se todos saíssem agora: <strong>{{ formatarMoeda(totalAgora) }}</strong>
      </template>
    </p>

    <!-- Celular: cartões -->
    <div v-if="telaPequena" class="cartoes">
      <p v-if="!carregando && filtrados.length === 0" class="texto-suave vazio">
        Nenhum veículo estacionado.
      </p>
      <button
        v-for="r in filtrados"
        :key="r.id"
        type="button"
        class="cartao"
        @click="registroParaSaida = r"
      >
        <span class="cartao-topo">
          <strong class="placa-veiculo">{{ formatarPlaca(r.veiculo.placa) }}</strong>
          <span class="vaga">{{ r.vaga.numero }}</span>
        </span>
        <span class="texto-suave">{{ r.cliente.nome }} · <IconeVeiculo :tipo="r.veiculo.tipo" class="icone-tipo" />{{ NOMES_TIPO[r.veiculo.tipo] }}</span>
        <span class="cartao-rodape">
          <span class="tempo">
            <i class="pi pi-clock" aria-hidden="true" />
            <span class="numeros">{{ cronometro(r) }}</span>
          </span>
          <strong class="numeros">{{ valorAgora(r) }}</strong>
        </span>
      </button>
    </div>

    <!-- Computador: tabela -->
    <DataTable
      v-else
      :value="filtrados"
      :loading="carregando"
      data-key="id"
      striped-rows
      size="small"
    >
      <template #empty>Nenhum veículo estacionado.</template>
      <Column header="Placa">
        <template #body="{ data }">
          <strong class="placa-veiculo">{{ formatarPlaca((data as RegistroDetalhado).veiculo.placa) }}</strong>
        </template>
      </Column>
      <Column header="Veículo">
        <template #body="{ data }">
          <IconeVeiculo :tipo="(data as RegistroDetalhado).veiculo.tipo" class="icone-tipo" />{{ NOMES_TIPO[(data as RegistroDetalhado).veiculo.tipo] }}
          <span v-if="(data as RegistroDetalhado).veiculo.modelo" class="texto-suave">
            · {{ (data as RegistroDetalhado).veiculo.modelo }}
          </span>
        </template>
      </Column>
      <Column field="cliente.nome" header="Cliente" />
      <Column field="vaga.numero" header="Vaga" />
      <Column header="Entrada">
        <template #body="{ data }">{{ formatarDataHora((data as RegistroDetalhado).entrada) }}</template>
      </Column>
      <Column header="Permanência">
        <template #body="{ data }">
          <span class="numeros">{{ cronometro(data as RegistroDetalhado) }}</span>
        </template>
      </Column>
      <Column header="Valor até agora" class="coluna-valor">
        <template #body="{ data }">
          <strong class="numeros">{{ valorAgora(data as RegistroDetalhado) }}</strong>
        </template>
      </Column>
      <Column header="" style="width: 1%">
        <template #body="{ data }">
          <Button
            label="Saída"
            icon="pi pi-sign-out"
            size="small"
            @click="registroParaSaida = data as RegistroDetalhado"
          />
        </template>
      </Column>
    </DataTable>

    <DialogoEntrada v-model:visible="entradaAberta" @concluido="carregar" />
    <DialogoSaida v-model:registro="registroParaSaida" @concluido="carregar" />
  </div>
</template>

<style scoped>
.tela {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.tela > p {
  margin: 0;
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
  border-left: 4px solid var(--vc-ocupada);
  border-radius: var(--vc-raio-sm);
  background: var(--vc-cartao);
  box-shadow: var(--vc-sombra);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.cartao-topo,
.cartao-rodape {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}
.numeros {
  font-variant-numeric: tabular-nums;
}
:deep(.coluna-valor) {
  text-align: right;
  white-space: nowrap;
}
:deep(th.coluna-valor .p-datatable-column-header-content) {
  justify-content: flex-end;
}
.vaga {
  font-weight: 600;
}
.tempo {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  font-weight: 500;
}
.vazio {
  text-align: center;
  padding: 2rem 0;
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
