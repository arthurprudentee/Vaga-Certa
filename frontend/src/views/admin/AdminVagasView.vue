<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import SelectButton from 'primevue/selectbutton'
import Tag from 'primevue/tag'
import Textarea from 'primevue/textarea'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, reactive, ref } from 'vue'
import { useTelaPequena } from '../../composables/uteis'
import { mensagemDeErro } from '../../services/api'
import { vagasAdminApi, vagasApi, type AlteracaoVaga } from '../../services/recursos'
import type { StatusVaga, TipoVeiculo, Vaga } from '../../types'
import {
  COR_STATUS_VAGA,
  NOMES_STATUS_VAGA,
  NOMES_TIPO,
  TIPOS_VEICULO,
} from '../../utils/rotulos'
import IconeVeiculo from '../../components/IconeVeiculo.vue'

const toast = useToast()
const confirm = useConfirm()
const telaPequena = useTelaPequena()

const vagas = ref<Vaga[]>([])
const carregando = ref(true)
const erro = ref('')
const filtroTipo = ref<TipoVeiculo | null>(null)

const opcoesFiltro = [
  { label: 'Todas', value: null },
  ...TIPOS_VEICULO.map((t) => ({ label: NOMES_TIPO[t], value: t })),
]
const opcoesTipo = TIPOS_VEICULO.map((t) => ({ label: NOMES_TIPO[t], value: t }))
const opcoesStatus = [
  { label: 'Livre', value: 'livre' },
  { label: 'Manutenção', value: 'manutencao' },
]

const visiveis = computed(() =>
  [...vagas.value]
    .filter((v) => !filtroTipo.value || v.tipo === filtroTipo.value)
    .sort((a, b) => a.numero.localeCompare(b.numero, 'pt-BR', { numeric: true })),
)

async function carregar() {
  try {
    vagas.value = await vagasApi.listar()
    erro.value = ''
  } catch (e) {
    erro.value = mensagemDeErro(e)
  } finally {
    carregando.value = false
  }
}
onMounted(carregar)

// ---------- Diálogo de criação/edição ----------
const dialogo = reactive({
  aberto: false,
  vaga: null as Vaga | null,
  numero: '',
  tipo: 'carro' as TipoVeiculo,
  status: 'livre' as 'livre' | 'manutencao',
  observacoes: '',
  erro: '',
  salvando: false,
})
const ocupada = computed(() => dialogo.vaga?.status === 'ocupada')

function abrir(vaga: Vaga | null) {
  Object.assign(dialogo, {
    aberto: true,
    vaga,
    numero: vaga?.numero ?? '',
    tipo: vaga?.tipo ?? 'carro',
    status: vaga?.status === 'manutencao' ? 'manutencao' : 'livre',
    observacoes: vaga?.observacoes ?? '',
    erro: '',
  })
}

async function salvar() {
  const numero = dialogo.numero.trim().toUpperCase()
  if (!/^[A-Z0-9-]{1,10}$/.test(numero)) {
    dialogo.erro = 'Número deve ter de 1 a 10 caracteres: letras, dígitos ou hífen'
    return
  }
  dialogo.salvando = true
  dialogo.erro = ''
  try {
    const original = dialogo.vaga
    if (original) {
      const alteracao: AlteracaoVaga = {}
      if (numero !== original.numero) alteracao.numero = numero
      if (!ocupada.value && dialogo.tipo !== original.tipo) alteracao.tipo = dialogo.tipo
      if (!ocupada.value && dialogo.status !== original.status) alteracao.status = dialogo.status
      const obs = dialogo.observacoes.trim()
      if (obs !== (original.observacoes ?? '')) alteracao.observacoes = obs || null
      if (Object.keys(alteracao).length) await vagasAdminApi.atualizar(original.id, alteracao)
    } else {
      await vagasAdminApi.criar({
        numero,
        tipo: dialogo.tipo,
        status: dialogo.status,
        ...(dialogo.observacoes.trim() && { observacoes: dialogo.observacoes.trim() }),
      })
    }
    toast.add({ severity: 'success', summary: original ? 'Vaga atualizada' : 'Vaga criada', detail: numero, life: 3000 })
    dialogo.aberto = false
    await carregar()
  } catch (e) {
    dialogo.erro = mensagemDeErro(e)
  } finally {
    dialogo.salvando = false
  }
}

function excluir(vaga: Vaga) {
  confirm.require({
    header: 'Excluir vaga?',
    message: `A vaga ${vaga.numero} será excluída. Vagas com histórico de uso não podem ser excluídas — coloque-as em manutenção.`,
    icon: 'pi pi-trash',
    acceptProps: { label: 'Excluir', severity: 'danger' },
    rejectProps: { label: 'Voltar', severity: 'secondary', outlined: true },
    accept: async () => {
      try {
        await vagasAdminApi.remover(vaga.id)
        toast.add({ severity: 'success', summary: 'Vaga excluída', detail: vaga.numero, life: 3000 })
        await carregar()
      } catch (e) {
        toast.add({ severity: 'error', summary: 'Não foi possível excluir', detail: mensagemDeErro(e), life: 6000 })
      }
    },
  })
}

const corStatus = (s: StatusVaga) => COR_STATUS_VAGA[s]
</script>

<template>
  <div class="tela">
    <div class="barra">
      <SelectButton
        v-model="filtroTipo"
        :options="opcoesFiltro"
        option-label="label"
        option-value="value"
        :allow-empty="false"
        class="filtro"
        aria-label="Filtrar por tipo">
        <template #option="{ option }">
          <span class="com-icone"><IconeVeiculo v-if="option.value" :tipo="option.value" />{{ option.label }}</span>
        </template>
      </SelectButton>
      <Button label="Nova vaga" icon="pi pi-plus" @click="abrir(null)" />
    </div>

    <Message v-if="erro" severity="error" :closable="false">{{ erro }}</Message>

    <div v-if="telaPequena" class="cartoes">
      <div v-for="v in visiveis" :key="v.id" class="cartao">
        <div class="cartao-dados">
          <span class="cartao-topo">
            <strong>{{ v.numero }}</strong>
            <Tag :value="NOMES_STATUS_VAGA[v.status]" :severity="corStatus(v.status)" />
          </span>
          <span class="texto-suave"><IconeVeiculo :tipo="v.tipo" class="icone-tipo" />{{ NOMES_TIPO[v.tipo] }}<template v-if="v.observacoes"> · {{ v.observacoes }}</template></span>
        </div>
        <div class="acoes">
          <Button icon="pi pi-pencil" text rounded severity="secondary" :aria-label="`Editar ${v.numero}`" @click="abrir(v)" />
          <Button icon="pi pi-trash" text rounded severity="danger" :aria-label="`Excluir ${v.numero}`" @click="excluir(v)" />
        </div>
      </div>
    </div>

    <DataTable v-else :value="visiveis" :loading="carregando" data-key="id" striped-rows size="small">
      <template #empty>Nenhuma vaga cadastrada.</template>
      <Column field="numero" header="Número" />
      <Column header="Tipo">
        <template #body="{ data }"><IconeVeiculo :tipo="(data as Vaga).tipo" class="icone-tipo" />{{ NOMES_TIPO[(data as Vaga).tipo] }}</template>
      </Column>
      <Column header="Status">
        <template #body="{ data }">
          <Tag :value="NOMES_STATUS_VAGA[(data as Vaga).status]" :severity="corStatus((data as Vaga).status)" />
        </template>
      </Column>
      <Column header="Observações">
        <template #body="{ data }">
          <span :class="{ 'texto-suave': !(data as Vaga).observacoes }">{{ (data as Vaga).observacoes ?? '—' }}</span>
        </template>
      </Column>
      <Column style="width: 1%; white-space: nowrap">
        <template #body="{ data }">
          <Button icon="pi pi-pencil" text rounded severity="secondary" :aria-label="`Editar ${(data as Vaga).numero}`" @click="abrir(data as Vaga)" />
          <Button icon="pi pi-trash" text rounded severity="danger" :aria-label="`Excluir ${(data as Vaga).numero}`" @click="excluir(data as Vaga)" />
        </template>
      </Column>
    </DataTable>

    <p class="texto-suave rodape">{{ visiveis.length }} vaga(s)</p>

    <Dialog
      v-model:visible="dialogo.aberto"
      modal
      :header="dialogo.vaga ? `Editar vaga ${dialogo.vaga.numero}` : 'Nova vaga'"
      :style="{ width: '28rem' }"
      :breakpoints="{ '575px': '95vw' }"
      :draggable="false"
    >
      <form id="form-vaga" class="formulario" novalidate @submit.prevent="salvar">
        <Message v-if="ocupada" severity="info" :closable="false">
          Vaga ocupada: tipo e status só podem mudar depois da saída do veículo.
        </Message>
        <div class="campo">
          <label for="vaga-numero">Número</label>
          <InputText
            id="vaga-numero"
            :model-value="dialogo.numero"
            placeholder="A-11"
            maxlength="10"
            autocomplete="off"
            fluid
            @update:model-value="(v) => (dialogo.numero = (v ?? '').toUpperCase())"
          />
        </div>
        <div class="campo">
          <label>Tipo de veículo</label>
          <SelectButton
            v-model="dialogo.tipo"
            :options="opcoesTipo"
            option-label="label"
            option-value="value"
            :allow-empty="false"
            :disabled="ocupada"
            class="filtro">
        <template #option="{ option }">
          <span class="com-icone"><IconeVeiculo v-if="option.value" :tipo="option.value" />{{ option.label }}</span>
        </template>
      </SelectButton>
        </div>
        <div v-if="!ocupada" class="campo">
          <label>Status</label>
          <SelectButton
            v-model="dialogo.status"
            :options="opcoesStatus"
            option-label="label"
            option-value="value"
            :allow-empty="false"
          />
        </div>
        <div class="campo">
          <label for="vaga-obs">Observações <small class="texto-suave">(opcional)</small></label>
          <Textarea id="vaga-obs" v-model="dialogo.observacoes" rows="2" maxlength="500" auto-resize fluid />
        </div>
        <Message v-if="dialogo.erro" severity="error" :closable="false">{{ dialogo.erro }}</Message>
      </form>
      <template #footer>
        <Button label="Cancelar" severity="secondary" text @click="dialogo.aberto = false" />
        <Button type="submit" form="form-vaga" label="Salvar" icon="pi pi-check" :loading="dialogo.salvando" />
      </template>
    </Dialog>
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
  align-items: center;
}
.filtro {
  flex-wrap: wrap;
}
/* No celular, os tipos ficam numa linha que rola para o lado. */
@media (max-width: 768px) {
  .filtro {
    flex-wrap: nowrap;
    max-width: 100%;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .filtro :deep(.p-togglebutton) {
    flex-shrink: 0;
  }
}
.formulario {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.campo {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}
.campo > label {
  font-weight: 500;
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
  gap: 0.25rem;
  min-width: 0;
}
.cartao-topo {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.acoes {
  display: flex;
}
.rodape {
  margin: 0;
  font-size: 0.875rem;
}
@media (max-width: 768px) {
  .barra > :deep(.p-button) {
    width: 100%;
  }
}
</style>
