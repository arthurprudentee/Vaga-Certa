<script setup lang="ts">
import AutoComplete, { type AutoCompleteCompleteEvent } from 'primevue/autocomplete'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import DatePicker from 'primevue/datepicker'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import Textarea from 'primevue/textarea'
import { useToast } from 'primevue/usetoast'
import { computed, reactive, ref, watch } from 'vue'
import { mensagemDeErro } from '../../services/api'
import { clientesApi, mensalistasApi, type AlteracaoContrato } from '../../services/recursos'
import type { Cliente, ContratoMensalista, Veiculo } from '../../types'
import { formatarCpf, formatarPlaca } from '../../utils/formatacao'
import { formatarData, inicioDoDia } from '../../utils/mensalistas'
import { NOMES_TIPO } from '../../utils/rotulos'
import IconeVeiculo from '../IconeVeiculo.vue'

type Dono = Pick<Cliente, 'id' | 'nome' | 'cpf'>

const visivel = defineModel<boolean>('visible', { required: true })
const props = defineProps<{
  /** Contrato a editar; sem ele, cria um novo. */
  contrato?: ContratoMensalista | null
  /** Cliente já definido (ex.: criando pela tela do cliente). */
  clienteFixo?: Dono | null
}>()
const emit = defineEmits<{ salvo: [contrato: ContratoMensalista] }>()

const toast = useToast()
const form = reactive({
  cliente: null as Dono | null,
  veiculoIds: [] as string[],
  valorMensal: null as number | null,
  carenciaDias: 5 as number | null,
  inicio: new Date() as Date | null,
  observacoes: '',
})
const veiculos = ref<Veiculo[]>([])
const sugestoes = ref<Cliente[]>([])
const carregandoVeiculos = ref(false)
const erro = ref('')
const salvando = ref(false)
const editando = computed(() => !!props.contrato)
/** O AutoComplete guarda texto enquanto a pessoa digita; só vale um cliente escolhido da lista. */
const clienteEscolhido = computed(() =>
  form.cliente && typeof form.cliente === 'object' ? form.cliente : null,
)

watch(visivel, (aberto) => {
  if (!aberto) return
  erro.value = ''
  const c = props.contrato
  Object.assign(form, {
    cliente: c?.cliente ?? props.clienteFixo ?? null,
    veiculoIds: c?.veiculos.map((v) => v.id) ?? [],
    valorMensal: c?.valorMensal ?? null,
    carenciaDias: c?.carenciaDias ?? 5,
    inicio: c ? new Date(c.inicio) : new Date(),
    observacoes: c?.observacoes ?? '',
  })
})

// Ao escolher o cliente, carrega os veículos dele (e marca todos num contrato novo).
watch(clienteEscolhido, async (cliente) => {
  veiculos.value = []
  if (!cliente) return
  carregandoVeiculos.value = true
  try {
    veiculos.value = (await clientesApi.obter(cliente.id)).veiculos
    if (!editando.value) form.veiculoIds = veiculos.value.map((v) => v.id)
  } catch (e) {
    erro.value = mensagemDeErro(e)
  } finally {
    carregandoVeiculos.value = false
  }
})

async function buscarClientes(evento: AutoCompleteCompleteEvent) {
  try {
    sugestoes.value = (await clientesApi.buscar(evento.query)).itens
  } catch {
    sugestoes.value = []
  }
}

async function salvar() {
  erro.value = ''
  const cliente = clienteEscolhido.value
  if (!cliente) return void (erro.value = 'Escolha o cliente na lista')
  if (form.veiculoIds.length === 0) return void (erro.value = 'Escolha ao menos um veículo')
  if (!form.valorMensal || form.valorMensal <= 0) return void (erro.value = 'Informe o valor da mensalidade')
  if (!form.inicio) return void (erro.value = 'Informe o início do contrato')

  salvando.value = true
  try {
    let salvo: ContratoMensalista
    const observacoes = form.observacoes.trim()
    if (props.contrato) {
      const original = props.contrato
      const alteracao: AlteracaoContrato = {}
      const mesmosVeiculos =
        form.veiculoIds.length === original.veiculos.length &&
        original.veiculos.every((v) => form.veiculoIds.includes(v.id))
      if (!mesmosVeiculos) alteracao.veiculoIds = form.veiculoIds
      if (form.valorMensal !== original.valorMensal) alteracao.valorMensal = form.valorMensal
      if ((form.carenciaDias ?? 0) !== original.carenciaDias) alteracao.carenciaDias = form.carenciaDias ?? 0
      if (observacoes !== (original.observacoes ?? '')) alteracao.observacoes = observacoes || null
      salvo = Object.keys(alteracao).length
        ? await mensalistasApi.atualizar(original.id, alteracao)
        : original
    } else {
      salvo = await mensalistasApi.criar({
        clienteId: cliente.id,
        veiculoIds: form.veiculoIds,
        valorMensal: form.valorMensal,
        carenciaDias: form.carenciaDias ?? 0,
        inicio: inicioDoDia(form.inicio),
        ...(observacoes && { observacoes }),
      })
    }
    toast.add({
      severity: 'success',
      summary: editando.value ? 'Contrato atualizado' : 'Contrato criado',
      detail: salvo.cliente.nome,
      life: 3000,
    })
    visivel.value = false
    emit('salvo', salvo)
  } catch (e) {
    erro.value = mensagemDeErro(e)
  } finally {
    salvando.value = false
  }
}
</script>

<template>
  <Dialog
    v-model:visible="visivel"
    modal
    :header="editando ? 'Editar contrato' : 'Novo mensalista'"
    :style="{ width: '32rem' }"
    :breakpoints="{ '575px': '95vw' }"
    :draggable="false"
  >
    <form id="form-contrato" class="formulario" novalidate @submit.prevent="salvar">
      <div class="campo">
        <label for="contrato-cliente">Cliente</label>
        <p v-if="editando || clienteFixo" class="fixo">{{ form.cliente?.nome }}</p>
        <AutoComplete
          v-else
          v-model="form.cliente"
          input-id="contrato-cliente"
          :suggestions="sugestoes"
          option-label="nome"
          placeholder="Busque por nome ou CPF"
          :delay="300"
          :min-length="2"
          force-selection
          fluid
          @complete="buscarClientes"
        >
          <template #option="{ option }">
            <div class="opcao-cliente">
              <span>{{ (option as Cliente).nome }}</span>
              <small class="texto-suave">{{ formatarCpf((option as Cliente).cpf) }}</small>
            </div>
          </template>
          <template #empty>Nenhum cliente encontrado. Cadastre-o em Clientes.</template>
        </AutoComplete>
      </div>

      <fieldset v-if="clienteEscolhido" class="campo veiculos">
        <legend>Veículos cobertos</legend>
        <small class="texto-suave">Só um deles por vez entra como mensalista; os outros pagam como avulsos.</small>
        <p v-if="carregandoVeiculos" class="texto-suave">Carregando veículos…</p>
        <p v-else-if="veiculos.length === 0" class="texto-suave">
          Este cliente não tem veículos. Cadastre um veículo antes.
        </p>
        <label v-for="v in veiculos" :key="v.id" class="opcao-veiculo">
          <Checkbox v-model="form.veiculoIds" :value="v.id" />
          <span class="placa-veiculo">{{ formatarPlaca(v.placa) }}</span>
          <span class="texto-suave">
            <IconeVeiculo :tipo="v.tipo" class="icone-tipo" />{{ NOMES_TIPO[v.tipo] }}<template v-if="v.modelo"> · {{ v.modelo }}</template>
          </span>
        </label>
      </fieldset>

      <div class="linha">
        <div class="campo">
          <label for="contrato-valor">Mensalidade</label>
          <InputNumber
            v-model="form.valorMensal"
            input-id="contrato-valor"
            mode="currency"
            currency="BRL"
            locale="pt-BR"
            :min="0"
            :max="100000"
            fluid
          />
        </div>
        <div class="campo">
          <label for="contrato-carencia">Carência (dias)</label>
          <InputNumber v-model="form.carenciaDias" input-id="contrato-carencia" :min="0" :max="60" show-buttons fluid />
        </div>
      </div>

      <div class="campo">
        <label for="contrato-inicio">Início</label>
        <p v-if="editando && contrato" class="fixo">
          {{ formatarData(contrato.inicio) }}
          <small class="texto-suave">— o vencimento é todo mês neste dia</small>
        </p>
        <template v-else>
          <DatePicker v-model="form.inicio" input-id="contrato-inicio" date-format="dd/mm/yy" show-icon fluid />
          <small class="texto-suave">O vencimento será todo mês neste dia.</small>
        </template>
      </div>

      <div class="campo">
        <label for="contrato-obs">Observações <small class="texto-suave">(opcional)</small></label>
        <Textarea id="contrato-obs" v-model="form.observacoes" rows="2" maxlength="500" auto-resize fluid />
      </div>

      <Message v-if="erro" severity="error" :closable="false">{{ erro }}</Message>
    </form>

    <template #footer>
      <Button label="Cancelar" severity="secondary" text @click="visivel = false" />
      <Button type="submit" form="form-contrato" label="Salvar" icon="pi pi-check" :loading="salvando" />
    </template>
  </Dialog>
</template>

<style scoped>
.formulario {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.linha {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}
.campo {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  flex: 1;
  min-width: 10rem;
}
.campo > label,
.campo > legend {
  font-weight: 500;
}
.veiculos {
  margin: 0;
  padding: 0;
  border: 0;
}
.opcao-veiculo {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.375rem 0;
  cursor: pointer;
}
.fixo {
  margin: 0;
  font-weight: 500;
}
.opcao-cliente {
  display: flex;
  flex-direction: column;
}
</style>
