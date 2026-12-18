<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import SelectButton from 'primevue/selectbutton'
import Skeleton from 'primevue/skeleton'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import { computed, ref, watch } from 'vue'
import { useMeuCaixa } from '../../composables/useMeuCaixa'
import { ErroApi, mensagemDeErro } from '../../services/api'
import { registrosApi } from '../../services/recursos'
import { useAuthStore } from '../../stores/auth'
import type { FormaPagamento, PreviaSaida, RegistroDetalhado } from '../../types'
import { calcularTroco } from '../../utils/caixa'
import {
  formatarDataHora,
  formatarDuracao,
  formatarMoeda,
  formatarPlaca,
} from '../../utils/formatacao'
import { formatarData, NOMES_SITUACAO } from '../../utils/mensalistas'
import { FORMAS_PAGAMENTO, ICONES_FORMA, NOMES_FORMA, NOMES_TIPO } from '../../utils/rotulos'
import IconeVeiculo from '../IconeVeiculo.vue'

/** Registro em aberto a encerrar; `null` fecha o diálogo. */
const registro = defineModel<RegistroDetalhado | null>('registro', { required: true })
const emit = defineEmits<{ concluido: [] }>()

const auth = useAuthStore()
const toast = useToast()
const confirm = useConfirm()
const meuCaixa = useMeuCaixa()

const previa = ref<PreviaSaida | null>(null)
const erro = ref('')
const enviando = ref(false)

const forma = ref<FormaPagamento | null>(null)
/** Dinheiro entregue pelo cliente (opcional, só para calcular o troco). */
const recebido = ref<number | null>(null)
const fundoTroco = ref<number | null>(0)
const abrindoCaixa = ref(false)

const opcoesForma = FORMAS_PAGAMENTO.map((f) => ({ valor: f, rotulo: NOMES_FORMA[f], icone: ICONES_FORMA[f] }))

const visivel = computed({
  get: () => registro.value !== null,
  set: (v) => {
    if (!v) registro.value = null
  },
})

const cobrada = computed(() => (previa.value?.valor ?? 0) > 0)
/** Saída cobrada exige o caixa do operador aberto. */
const precisaAbrirCaixa = computed(() => cobrada.value && meuCaixa.carregado.value && !meuCaixa.caixa.value)
const troco = computed(() =>
  previa.value && forma.value === 'dinheiro' && recebido.value !== null
    ? calcularTroco(previa.value.valor, recebido.value)
    : null,
)
const recebidoInsuficiente = computed(
  () => forma.value === 'dinheiro' && recebido.value !== null && troco.value === null,
)
const podeConfirmar = computed(() => {
  if (!previa.value) return false
  if (!cobrada.value) return true
  return !!meuCaixa.caixa.value && !!forma.value && !recebidoInsuficiente.value
})

async function carregarPrevia(id: string) {
  previa.value = await registrosApi.previa(id)
}

// Ao abrir, busca o valor atual e o caixa do operador.
watch(registro, async (atual) => {
  previa.value = null
  erro.value = ''
  forma.value = null
  recebido.value = null
  fundoTroco.value = 0
  if (!atual) return
  try {
    await Promise.all([carregarPrevia(atual.id), meuCaixa.carregar()])
  } catch (e) {
    erro.value = mensagemDeErro(e)
  }
})

// Troco só faz sentido em dinheiro.
watch(forma, () => (recebido.value = null))

async function abrirCaixa() {
  abrindoCaixa.value = true
  try {
    await meuCaixa.abrir(fundoTroco.value ?? 0)
    toast.add({ severity: 'success', summary: 'Caixa aberto', detail: `Fundo de troco: ${formatarMoeda(fundoTroco.value ?? 0)}`, life: 4000 })
    erro.value = ''
  } catch (e) {
    erro.value = mensagemDeErro(e)
  } finally {
    abrindoCaixa.value = false
  }
}

async function confirmarSaida() {
  if (!registro.value || !previa.value) return
  const id = registro.value.id
  enviando.value = true
  try {
    const finalizado = await registrosApi.saida(id, {
      valorConfirmado: previa.value.valor,
      ...(cobrada.value && forma.value && { formaPagamento: forma.value }),
    })
    const detalhes = [formatarPlaca(finalizado.veiculo.placa), formatarMoeda(finalizado.valorCobrado ?? 0)]
    if (finalizado.formaPagamento) detalhes.push(NOMES_FORMA[finalizado.formaPagamento])
    if (troco.value) detalhes.push(`troco ${formatarMoeda(troco.value)}`)
    toast.add({ severity: 'success', summary: 'Saída registrada', detail: detalhes.join(' — '), life: 5000 })
    registro.value = null
    emit('concluido')
  } catch (e) {
    erro.value = mensagemDeErro(e)
    // O valor mudou desde a prévia (virou a hora) ou o caixa foi fechado em outra tela: atualiza.
    if (e instanceof ErroApi && e.status === 409) {
      recebido.value = null
      await Promise.allSettled([carregarPrevia(id), meuCaixa.carregar()])
    }
  } finally {
    enviando.value = false
  }
}

function cancelarEntrada() {
  const atual = registro.value
  if (!atual) return
  confirm.require({
    header: 'Cancelar entrada?',
    message: `A entrada de ${formatarPlaca(atual.veiculo.placa)} será cancelada sem cobrança e a vaga ${atual.vaga.numero} ficará livre. Use apenas para entradas lançadas por engano.`,
    icon: 'pi pi-exclamation-triangle',
    acceptProps: { label: 'Cancelar entrada', severity: 'danger' },
    rejectProps: { label: 'Voltar', severity: 'secondary', outlined: true },
    accept: async () => {
      try {
        await registrosApi.cancelar(atual.id)
        toast.add({ severity: 'info', summary: 'Entrada cancelada', life: 4000 })
        registro.value = null
        emit('concluido')
      } catch (e) {
        erro.value = mensagemDeErro(e)
      }
    },
  })
}
</script>

<template>
  <Dialog
    v-model:visible="visivel"
    modal
    header="Registrar saída"
    :style="{ width: '32rem' }"
    :breakpoints="{ '575px': '95vw' }"
    :draggable="false"
  >
    <div v-if="registro" class="conteudo">
      <div class="veiculo">
        <span class="placa-veiculo grande">{{ formatarPlaca(registro.veiculo.placa) }}</span>
        <span class="texto-suave">
          <IconeVeiculo :tipo="registro.veiculo.tipo" class="icone-tipo" />{{ NOMES_TIPO[registro.veiculo.tipo] }}
          <template v-if="registro.veiculo.modelo"> · {{ registro.veiculo.modelo }}</template>
        </span>
      </div>

      <dl class="dados">
        <dt>Cliente</dt>
        <dd>{{ registro.cliente.nome }}</dd>
        <dt>Vaga</dt>
        <dd>{{ registro.vaga.numero }}</dd>
        <dt>Entrada</dt>
        <dd>{{ formatarDataHora(registro.entrada) }}</dd>
        <dt>Permanência</dt>
        <dd>
          <Skeleton v-if="!previa && !erro" width="5rem" />
          <template v-else-if="previa">{{ formatarDuracao(previa.minutos) }}</template>
        </dd>
      </dl>

      <div class="valor">
        <span class="texto-suave">Valor a cobrar</span>
        <Skeleton v-if="!previa && !erro" width="8rem" height="2.5rem" />
        <strong v-else-if="previa">{{ formatarMoeda(previa.valor) }}</strong>
        <small v-if="previa?.mensalista?.isento" class="texto-suave">
          Mensalista ({{ NOMES_SITUACAO[previa.mensalista.situacao].toLowerCase() }}, vence em {{ formatarData(previa.mensalista.pagoAte) }}) — sem cobrança
        </small>
        <small v-else-if="previa?.valor === 0" class="texto-suave">Dentro da tolerância</small>
      </div>

      <Message v-if="previa?.mensalista && !previa.mensalista.isento" severity="warn" :closable="false">
        Mensalista com contrato {{ NOMES_SITUACAO[previa.mensalista.situacao].toLowerCase() }}
        (venceu em {{ formatarData(previa.mensalista.pagoAte) }}): cobrado como avulso. Se o cliente quitar a
        mensalidade em Mensalistas antes de sair, a saída fica sem cobrança.
      </Message>

      <!-- Saída cobrada sem caixa aberto: abre aqui mesmo -->
      <div v-if="precisaAbrirCaixa" class="abrir-caixa">
        <Message severity="warn" :closable="false">
          Seu caixa está fechado. Abra o caixa para registrar saídas cobradas.
        </Message>
        <div class="linha-campo">
          <div class="campo">
            <label for="saida-fundo">Fundo de troco</label>
            <InputNumber v-model="fundoTroco" input-id="saida-fundo" mode="currency" currency="BRL" locale="pt-BR" :min="0" :max="100000" fluid />
          </div>
          <Button label="Abrir caixa" icon="pi pi-lock-open" :loading="abrindoCaixa" @click="abrirCaixa" />
        </div>
      </div>

      <!-- Forma de pagamento -->
      <div v-else-if="previa && cobrada" class="pagamento">
        <span class="rotulo-campo" id="saida-forma">Forma de pagamento</span>
        <SelectButton
          v-model="forma"
          :options="opcoesForma"
          option-label="rotulo"
          option-value="valor"
          aria-labelledby="saida-forma"
          class="formas"
        >
          <template #option="{ option }">
            <i :class="option.icone" aria-hidden="true" />
            <span>{{ option.rotulo }}</span>
          </template>
        </SelectButton>

        <div v-if="forma === 'dinheiro'" class="linha-campo">
          <div class="campo">
            <label for="saida-recebido">Valor recebido <small class="texto-suave">(opcional)</small></label>
            <InputNumber
              v-model="recebido"
              input-id="saida-recebido"
              mode="currency"
              currency="BRL"
              locale="pt-BR"
              :min="0"
              :max="100000"
              :invalid="recebidoInsuficiente"
              fluid
            />
          </div>
          <div class="troco" aria-live="polite">
            <span class="texto-suave">Troco</span>
            <strong v-if="troco !== null">{{ formatarMoeda(troco) }}</strong>
            <small v-else-if="recebidoInsuficiente" class="texto-erro">Menor que o valor</small>
            <span v-else class="texto-suave">—</span>
          </div>
        </div>
      </div>

      <Message v-if="erro" severity="error" :closable="false">{{ erro }}</Message>
    </div>

    <template #footer>
      <div class="rodape">
        <Button
          v-if="auth.ehAdmin"
          label="Cancelar entrada"
          icon="pi pi-ban"
          severity="danger"
          text
          :disabled="enviando"
          @click="cancelarEntrada"
        />
        <Button
          :label="previa ? `Confirmar saída · ${formatarMoeda(previa.valor)}` : 'Confirmar saída'"
          icon="pi pi-check"
          :loading="enviando"
          :disabled="!podeConfirmar"
          @click="confirmarSaida"
        />
      </div>
    </template>
  </Dialog>
</template>

<style scoped>
.conteudo {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.veiculo {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.375rem;
}
.dados {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.375rem 1rem;
  margin: 0;
}
.dados dt {
  color: var(--p-text-muted-color);
}
.dados dd {
  margin: 0;
  font-weight: 500;
}
.valor {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
  padding: 1rem;
  border-radius: var(--vc-raio-sm);
  background: var(--vc-hover);
}
.valor strong {
  font-size: 2rem;
  color: var(--p-primary-color);
}
.abrir-caixa,
.pagamento {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.rotulo-campo,
.campo label {
  font-size: 0.8125rem;
  color: var(--vc-texto-suave);
}
.formas {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.formas :deep(.p-togglebutton-content) {
  flex-direction: column;
  gap: 0.25rem;
}
.linha-campo {
  display: flex;
  align-items: flex-end;
  gap: 0.75rem;
}
.campo {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.3rem;
}
.troco {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  min-width: 7rem;
  padding-bottom: 0.4rem;
}
.troco strong {
  font-size: 1.25rem;
  font-variant-numeric: tabular-nums;
}
.texto-erro {
  color: var(--p-red-500);
}
@media (max-width: 575px) {
  .formas {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.rodape {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.5rem;
  width: 100%;
}
</style>
