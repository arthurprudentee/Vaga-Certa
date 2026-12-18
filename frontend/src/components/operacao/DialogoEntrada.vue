<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'
import SelectButton from 'primevue/selectbutton'
import { useToast } from 'primevue/usetoast'
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { ErroApi, mensagemDeErro } from '../../services/api'
import { clientesApi, mensalistasApi, registrosApi, vagasApi, veiculosApi } from '../../services/recursos'
import type { Cliente, MensalistaDoVeiculo, TipoVeiculo, Vaga } from '../../types'
import { apenasDigitos, cpfValido, normalizarPlaca, placaValida } from '../../utils/documentos'
import {
  formatarCpf,
  formatarPlaca,
  mascararCpf,
  mascararTelefone,
} from '../../utils/formatacao'
import { formatarData } from '../../utils/mensalistas'
import { NOMES_TIPO, TIPOS_VEICULO } from '../../utils/rotulos'
import IconeVeiculo from '../IconeVeiculo.vue'

const visivel = defineModel<boolean>('visible', { required: true })
const props = defineProps<{ vagaInicial?: Vaga | null }>()
const emit = defineEmits<{ concluido: [] }>()

const toast = useToast()

/** Veículo escolhido para a entrada (encontrado ou recém-cadastrado). */
interface VeiculoEscolhido {
  id: string
  placa: string
  tipo: TipoVeiculo
  modelo?: string
  nomeCliente: string
}

type Etapa = 'placa' | 'cadastro' | 'vaga'
const etapa = ref<Etapa>('placa')
const placa = ref('')
const veiculo = ref<VeiculoEscolhido | null>(null)
const vagasLivres = ref<Vaga[]>([])
const vagaId = ref<string | null>(null)
/** Contrato de mensalista que cobre o veículo (consultado na etapa da vaga). */
const mensalista = ref<MensalistaDoVeiculo | null>(null)
const carregando = ref(false)
const erro = ref('')
const campoPlaca = ref<{ $el: HTMLInputElement } | null>(null)

// Cadastro rápido (placa não encontrada)
const cadastro = reactive({
  cpf: '',
  clienteExistente: null as Cliente | null,
  cpfConferido: false,
  nome: '',
  telefone: '',
  tipo: 'carro' as TipoVeiculo,
  modelo: '',
  cor: '',
})
const opcoesTipo = TIPOS_VEICULO.map((t) => ({ label: NOMES_TIPO[t], value: t }))

const placaNormalizada = computed(() => normalizarPlaca(placa.value))
/** Aviso na etapa da vaga: se o veículo entra como mensalista ou paga como avulso. */
const avisoMensalista = computed(() => {
  const m = mensalista.value
  if (!m?.contrato) return null
  const { situacao, pagoAte } = m.contrato
  if (m.outroVeiculoEstacionado) {
    return {
      severidade: 'warn' as const,
      texto: `Mensalista, mas o veículo ${formatarPlaca(m.outroVeiculoEstacionado)} do mesmo contrato já está estacionado: este entra como avulso.`,
    }
  }
  if (situacao === 'em_dia') {
    return { severidade: 'success' as const, texto: `Mensalista em dia (vence em ${formatarData(pagoAte)}): sai sem cobrança.` }
  }
  if (situacao === 'carencia') {
    return {
      severidade: 'warn' as const,
      texto: `Mensalidade venceu em ${formatarData(pagoAte)} e está na carência: sai sem cobrança, mas avise o cliente.`,
    }
  }
  return {
    severidade: 'error' as const,
    texto: `Mensalidade atrasada desde ${formatarData(pagoAte)}: paga como avulso, a menos que quite a mensalidade antes de sair.`,
  }
})
const titulo = computed(() =>
  props.vagaInicial ? `Entrada na vaga ${props.vagaInicial.numero}` : 'Registrar entrada',
)

// Reinicia tudo a cada abertura.
watch(visivel, async (aberto) => {
  if (!aberto) return
  etapa.value = 'placa'
  placa.value = ''
  veiculo.value = null
  vagaId.value = null
  mensalista.value = null
  erro.value = ''
  Object.assign(cadastro, {
    cpf: '',
    clienteExistente: null,
    cpfConferido: false,
    nome: '',
    telefone: '',
    tipo: props.vagaInicial?.tipo ?? 'carro',
    modelo: '',
    cor: '',
  })
  await nextTick()
  campoPlaca.value?.$el.focus()
})

// ---------- Etapa 1: placa ----------
async function buscarPlaca() {
  erro.value = ''
  if (!placaValida(placaNormalizada.value)) {
    erro.value = 'Placa inválida (use ABC1234 ou ABC1D23)'
    return
  }
  carregando.value = true
  try {
    const encontrado = await veiculosApi.porPlaca(placaNormalizada.value)
    veiculo.value = {
      id: encontrado.id,
      placa: encontrado.placa,
      tipo: encontrado.tipo,
      ...(encontrado.modelo && { modelo: encontrado.modelo }),
      nomeCliente: encontrado.cliente.nome,
    }
    await irParaVaga()
  } catch (e) {
    if (e instanceof ErroApi && e.status === 404) {
      etapa.value = 'cadastro'
    } else {
      erro.value = mensagemDeErro(e)
    }
  } finally {
    carregando.value = false
  }
}

// ---------- Etapa 2 (opcional): cadastro rápido ----------
async function conferirCpf() {
  erro.value = ''
  cadastro.clienteExistente = null
  cadastro.cpfConferido = false
  const cpf = apenasDigitos(cadastro.cpf)
  if (!cpfValido(cpf)) {
    erro.value = 'CPF inválido'
    return
  }
  carregando.value = true
  try {
    const { itens } = await clientesApi.buscar(cpf)
    cadastro.clienteExistente = itens.find((c) => c.cpf === cpf) ?? null
    cadastro.cpfConferido = true
  } catch (e) {
    erro.value = mensagemDeErro(e)
  } finally {
    carregando.value = false
  }
}

async function cadastrarEContinuar() {
  erro.value = ''
  if (!cadastro.cpfConferido) return conferirCpf()
  const novoCliente = !cadastro.clienteExistente
  if (novoCliente && cadastro.nome.trim().length < 2) {
    erro.value = 'Informe o nome do cliente'
    return
  }
  if (novoCliente && !/^\d{10,11}$/.test(apenasDigitos(cadastro.telefone))) {
    erro.value = 'Telefone deve ter DDD + número'
    return
  }

  carregando.value = true
  try {
    const cliente =
      cadastro.clienteExistente ??
      (await clientesApi.criar({
        nome: cadastro.nome.trim(),
        cpf: apenasDigitos(cadastro.cpf),
        telefone: apenasDigitos(cadastro.telefone),
      }))
    // Se o cliente acabou de ser criado e o veículo falhar, ele fica cadastrado
    // (sem problema: na próxima tentativa o CPF já é encontrado).
    cadastro.clienteExistente = cliente

    const criado = await veiculosApi.criar({
      placa: placaNormalizada.value,
      tipo: cadastro.tipo,
      clienteId: cliente.id,
      ...(cadastro.modelo.trim() && { modelo: cadastro.modelo.trim() }),
      ...(cadastro.cor.trim() && { cor: cadastro.cor.trim() }),
    })
    veiculo.value = {
      id: criado.id,
      placa: criado.placa,
      tipo: criado.tipo,
      ...(criado.modelo && { modelo: criado.modelo }),
      nomeCliente: cliente.nome,
    }
    toast.add({ severity: 'success', summary: 'Veículo cadastrado', life: 3000 })
    await irParaVaga()
  } catch (e) {
    erro.value = mensagemDeErro(e)
  } finally {
    carregando.value = false
  }
}

// ---------- Etapa 3: vaga ----------
async function irParaVaga() {
  if (!veiculo.value) return
  etapa.value = 'vaga'
  const [livres, doVeiculo] = await Promise.all([
    vagasApi.listar({ status: 'livre', tipo: veiculo.value.tipo }),
    // Sem o aviso a entrada ainda funciona: a API decide sozinha se é mensalista.
    mensalistasApi.doVeiculo(veiculo.value.id).catch(() => null),
  ])
  vagasLivres.value = livres
  mensalista.value = doVeiculo
  const inicial = props.vagaInicial
  if (inicial && vagasLivres.value.some((v) => v.id === inicial.id)) {
    vagaId.value = inicial.id
  } else if (inicial) {
    erro.value = `A vaga ${inicial.numero} é para ${NOMES_TIPO[inicial.tipo].toLowerCase()} e o veículo é ${NOMES_TIPO[veiculo.value.tipo].toLowerCase()}. Escolha outra vaga.`
  }
}

async function confirmarEntrada() {
  if (!veiculo.value || !vagaId.value) return
  erro.value = ''
  carregando.value = true
  try {
    const registro = await registrosApi.entrada(veiculo.value.placa, vagaId.value)
    toast.add({
      severity: 'success',
      summary: 'Entrada registrada',
      detail: `${formatarPlaca(registro.veiculo.placa)} na vaga ${registro.vaga.numero}`,
      life: 4000,
    })
    visivel.value = false
    emit('concluido')
  } catch (e) {
    erro.value = mensagemDeErro(e)
    // A vaga pode ter sido ocupada por outra pessoa: atualiza a lista.
    vagasLivres.value = await vagasApi.listar({ status: 'livre', tipo: veiculo.value.tipo })
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <Dialog
    v-model:visible="visivel"
    modal
    :header="titulo"
    :style="{ width: '32rem' }"
    :breakpoints="{ '575px': '95vw' }"
    :draggable="false"
  >
    <div class="conteudo">
      <!-- Etapa 1: placa -->
      <form v-if="etapa === 'placa'" class="campo" @submit.prevent="buscarPlaca">
        <label for="placa-entrada">Placa do veículo</label>
        <div class="linha">
          <InputText
            id="placa-entrada"
            ref="campoPlaca"
            v-model="placa"
            class="input-placa"
            placeholder="ABC1D23"
            maxlength="8"
            autocomplete="off"
            :disabled="carregando"
            fluid
          />
          <Button type="submit" label="Buscar" icon="pi pi-search" :loading="carregando" />
        </div>
      </form>

      <!-- Veículo identificado / placa nova -->
      <div v-else class="resumo-veiculo">
        <span class="placa-veiculo grande">{{ formatarPlaca(veiculo?.placa ?? placaNormalizada) }}</span>
        <span v-if="veiculo" class="texto-suave">
          <IconeVeiculo :tipo="veiculo.tipo" class="icone-tipo" />{{ NOMES_TIPO[veiculo.tipo] }}<template v-if="veiculo.modelo"> · {{ veiculo.modelo }}</template>
          · {{ veiculo.nomeCliente }}
        </span>
        <span v-else class="texto-suave">Placa não cadastrada — cadastre o cliente e o veículo</span>
      </div>

      <!-- Etapa 2: cadastro rápido -->
      <form v-if="etapa === 'cadastro'" class="formulario" @submit.prevent="cadastrarEContinuar">
        <div class="campo">
          <label for="cpf-entrada">CPF do cliente</label>
          <div class="linha">
            <InputText
              id="cpf-entrada"
              :model-value="cadastro.cpf"
              inputmode="numeric"
              placeholder="000.000.000-00"
              maxlength="14"
              autocomplete="off"
              :disabled="carregando"
              fluid
              @update:model-value="
                (v) => {
                  cadastro.cpf = mascararCpf(v ?? '')
                  cadastro.cpfConferido = false
                }
              "
            />
            <Button
              type="button"
              label="Conferir"
              severity="secondary"
              :loading="carregando && !cadastro.cpfConferido"
              @click="conferirCpf"
            />
          </div>
        </div>

        <template v-if="cadastro.cpfConferido">
          <Message v-if="cadastro.clienteExistente" severity="info" :closable="false">
            Cliente encontrado: <strong>{{ cadastro.clienteExistente.nome }}</strong>
            ({{ formatarCpf(cadastro.clienteExistente.cpf) }})
          </Message>
          <template v-else>
            <div class="campo">
              <label for="nome-entrada">Nome do cliente</label>
              <InputText id="nome-entrada" v-model="cadastro.nome" fluid />
            </div>
            <div class="campo">
              <label for="tel-entrada">Telefone</label>
              <InputText
                id="tel-entrada"
                :model-value="cadastro.telefone"
                inputmode="tel"
                placeholder="(11) 98888-7777"
                maxlength="15"
                fluid
                @update:model-value="(v) => (cadastro.telefone = mascararTelefone(v ?? ''))"
              />
            </div>
          </template>

          <div class="campo">
            <label>Tipo do veículo</label>
            <SelectButton
              v-model="cadastro.tipo"
              :options="opcoesTipo"
              option-label="label"
              option-value="value"
              :allow-empty="false">
        <template #option="{ option }">
          <span class="com-icone"><IconeVeiculo v-if="option.value" :tipo="option.value" />{{ option.label }}</span>
        </template>
      </SelectButton>
          </div>
          <div class="linha">
            <div class="campo">
              <label for="modelo-entrada">Modelo <small class="texto-suave">(opcional)</small></label>
              <InputText id="modelo-entrada" v-model="cadastro.modelo" fluid />
            </div>
            <div class="campo">
              <label for="cor-entrada">Cor <small class="texto-suave">(opcional)</small></label>
              <InputText id="cor-entrada" v-model="cadastro.cor" fluid />
            </div>
          </div>
        </template>
      </form>

      <Message v-if="etapa === 'vaga' && avisoMensalista" :severity="avisoMensalista.severidade" :closable="false">
        <i class="pi pi-calendar" aria-hidden="true" /> {{ avisoMensalista.texto }}
      </Message>

      <!-- Etapa 3: vaga -->
      <div v-if="etapa === 'vaga'" class="campo">
        <label for="vaga-entrada">Vaga</label>
        <Select
          v-model="vagaId"
          input-id="vaga-entrada"
          :options="vagasLivres"
          option-label="numero"
          option-value="id"
          :placeholder="vagasLivres.length ? 'Escolha uma vaga livre' : 'Nenhuma vaga livre deste tipo'"
          :disabled="!vagasLivres.length"
          filter
          filter-placeholder="Buscar vaga"
          fluid
        />
      </div>

      <Message v-if="erro" severity="error" :closable="false">{{ erro }}</Message>
    </div>

    <template #footer>
      <Button
        v-if="etapa !== 'placa'"
        label="Trocar placa"
        icon="pi pi-arrow-left"
        severity="secondary"
        text
        :disabled="carregando"
        @click="etapa = 'placa'; veiculo = null; erro = ''"
      />
      <Button
        v-if="etapa === 'cadastro'"
        :label="cadastro.cpfConferido ? 'Cadastrar e continuar' : 'Conferir CPF'"
        icon="pi pi-arrow-right"
        icon-pos="right"
        :loading="carregando"
        @click="cadastrarEContinuar"
      />
      <Button
        v-if="etapa === 'vaga'"
        label="Confirmar entrada"
        icon="pi pi-check"
        :loading="carregando"
        :disabled="!vagaId"
        @click="confirmarEntrada"
      />
    </template>
  </Dialog>
</template>

<style scoped>
.conteudo,
.formulario {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.campo {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  flex: 1;
  min-width: 0;
}
.campo > label {
  font-weight: 500;
}
.linha {
  display: flex;
  gap: 0.5rem;
  align-items: flex-end;
}
.input-placa {
  text-transform: uppercase;
  font-size: 1.25rem;
  letter-spacing: 0.08em;
  font-weight: 600;
}
.resumo-veiculo {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.375rem;
  padding: 0.75rem 1rem;
  border-radius: var(--vc-raio-sm);
  background: var(--vc-hover);
}
</style>
