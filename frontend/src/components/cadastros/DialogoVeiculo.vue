<script setup lang="ts">
import AutoComplete, { type AutoCompleteCompleteEvent } from 'primevue/autocomplete'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import SelectButton from 'primevue/selectbutton'
import { useToast } from 'primevue/usetoast'
import { computed, reactive, ref, watch } from 'vue'
import { mensagemDeErro } from '../../services/api'
import { clientesApi, veiculosApi, type AlteracaoVeiculo } from '../../services/recursos'
import type { Cliente, TipoVeiculo, Veiculo, VeiculoDetalhado } from '../../types'
import { normalizarPlaca, placaValida } from '../../utils/documentos'
import { formatarCpf } from '../../utils/formatacao'
import { NOMES_TIPO, TIPOS_VEICULO } from '../../utils/rotulos'
import IconeVeiculo from '../IconeVeiculo.vue'

type Dono = Pick<Cliente, 'id' | 'nome' | 'cpf'>

const visivel = defineModel<boolean>('visible', { required: true })
const props = defineProps<{
  /** Veículo a editar; sem ele, cria um novo. */
  veiculo?: VeiculoDetalhado | null
  /** Dono já definido (ex.: adicionando pela tela do cliente); esconde a escolha de dono. */
  donoFixo?: Dono | null
}>()
const emit = defineEmits<{ salvo: [veiculo: Veiculo] }>()

const toast = useToast()
const form = reactive({
  placa: '',
  tipo: 'carro' as TipoVeiculo,
  modelo: '',
  cor: '',
  dono: null as Dono | null,
})
const sugestoes = ref<Cliente[]>([])
const erro = ref('')
const salvando = ref(false)
const editando = computed(() => !!props.veiculo)
const opcoesTipo = TIPOS_VEICULO.map((t) => ({ label: NOMES_TIPO[t], value: t }))

watch(visivel, (aberto) => {
  if (!aberto) return
  erro.value = ''
  const v = props.veiculo
  Object.assign(form, {
    placa: v?.placa ?? '',
    tipo: v?.tipo ?? 'carro',
    modelo: v?.modelo ?? '',
    cor: v?.cor ?? '',
    dono: props.donoFixo ?? v?.cliente ?? null,
  })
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
  const placa = normalizarPlaca(form.placa)
  if (!placaValida(placa)) return void (erro.value = 'Placa inválida (use ABC1234 ou ABC1D23)')
  // O AutoComplete guarda texto enquanto a pessoa digita; só vale um cliente escolhido da lista.
  if (!form.dono || typeof form.dono !== 'object') {
    return void (erro.value = 'Escolha o dono do veículo na lista')
  }

  salvando.value = true
  try {
    let salvo: Veiculo
    if (props.veiculo) {
      const original = props.veiculo
      const alteracao: AlteracaoVeiculo = {}
      if (placa !== original.placa) alteracao.placa = placa
      if (form.tipo !== original.tipo) alteracao.tipo = form.tipo
      if (form.dono.id !== original.clienteId) alteracao.clienteId = form.dono.id
      if (form.modelo.trim() !== (original.modelo ?? '')) alteracao.modelo = form.modelo.trim() || null
      if (form.cor.trim() !== (original.cor ?? '')) alteracao.cor = form.cor.trim() || null
      salvo = Object.keys(alteracao).length
        ? await veiculosApi.atualizar(original.id, alteracao)
        : original
    } else {
      salvo = await veiculosApi.criar({
        placa,
        tipo: form.tipo,
        clienteId: form.dono.id,
        ...(form.modelo.trim() && { modelo: form.modelo.trim() }),
        ...(form.cor.trim() && { cor: form.cor.trim() }),
      })
    }
    toast.add({
      severity: 'success',
      summary: editando.value ? 'Veículo atualizado' : 'Veículo cadastrado',
      detail: salvo.placa,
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
    :header="editando ? 'Editar veículo' : 'Novo veículo'"
    :style="{ width: '30rem' }"
    :breakpoints="{ '575px': '95vw' }"
    :draggable="false"
  >
    <form id="form-veiculo" class="formulario" novalidate @submit.prevent="salvar">
      <div class="campo">
        <label for="veiculo-placa">Placa</label>
        <InputText
          id="veiculo-placa"
          :model-value="form.placa"
          class="input-placa"
          placeholder="ABC1D23"
          maxlength="8"
          autocomplete="off"
          fluid
          @update:model-value="(v) => (form.placa = normalizarPlaca(v ?? ''))"
        />
      </div>

      <div class="campo">
        <label>Tipo</label>
        <SelectButton
          v-model="form.tipo"
          :options="opcoesTipo"
          option-label="label"
          option-value="value"
          :allow-empty="false"
          class="tipos">
        <template #option="{ option }">
          <span class="com-icone"><IconeVeiculo v-if="option.value" :tipo="option.value" />{{ option.label }}</span>
        </template>
      </SelectButton>
      </div>

      <div class="linha">
        <div class="campo">
          <label for="veiculo-modelo">Modelo <small class="texto-suave">(opcional)</small></label>
          <InputText id="veiculo-modelo" v-model="form.modelo" fluid />
        </div>
        <div class="campo">
          <label for="veiculo-cor">Cor <small class="texto-suave">(opcional)</small></label>
          <InputText id="veiculo-cor" v-model="form.cor" fluid />
        </div>
      </div>

      <div class="campo">
        <label for="veiculo-dono">Dono</label>
        <p v-if="donoFixo" class="dono-fixo">{{ donoFixo.nome }}</p>
        <template v-else>
          <AutoComplete
            v-model="form.dono"
            input-id="veiculo-dono"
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
          <small v-if="editando" class="texto-suave">Trocar o dono transfere o veículo.</small>
        </template>
      </div>

      <Message v-if="erro" severity="error" :closable="false">{{ erro }}</Message>
    </form>

    <template #footer>
      <Button label="Cancelar" severity="secondary" text @click="visivel = false" />
      <Button type="submit" form="form-veiculo" label="Salvar" icon="pi pi-check" :loading="salvando" />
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
.campo > label {
  font-weight: 500;
}
.input-placa {
  text-transform: uppercase;
  letter-spacing: 0.06em;
  font-weight: 600;
}
.tipos {
  flex-wrap: wrap;
}
.dono-fixo {
  margin: 0;
  font-weight: 500;
}
.opcao-cliente {
  display: flex;
  flex-direction: column;
}
</style>
