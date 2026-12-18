<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import SelectButton from 'primevue/selectbutton'
import { useToast } from 'primevue/usetoast'
import { computed, ref, watch } from 'vue'
import { useMeuCaixa } from '../../composables/useMeuCaixa'
import { ErroApi, mensagemDeErro } from '../../services/api'
import { mensalistasApi } from '../../services/recursos'
import type { ContratoComMensalidades, ContratoMensalista, FormaPagamento } from '../../types'
import { calcularTroco } from '../../utils/caixa'
import { formatarMoeda } from '../../utils/formatacao'
import { formatarData, mesesEmAberto, vencimentoDepoisDe } from '../../utils/mensalistas'
import { FORMAS_PAGAMENTO, ICONES_FORMA, NOMES_FORMA } from '../../utils/rotulos'

/** Contrato que vai receber o pagamento; `null` fecha o diálogo. */
const contrato = defineModel<ContratoMensalista | null>('contrato', { required: true })
const emit = defineEmits<{ pago: [contrato: ContratoComMensalidades] }>()

const toast = useToast()
const meuCaixa = useMeuCaixa()

const meses = ref<number | null>(1)
const forma = ref<FormaPagamento | null>(null)
const recebido = ref<number | null>(null)
const fundoTroco = ref<number | null>(0)
const abrindoCaixa = ref(false)
const enviando = ref(false)
const erro = ref('')

const opcoesForma = FORMAS_PAGAMENTO.map((f) => ({ valor: f, rotulo: NOMES_FORMA[f], icone: ICONES_FORMA[f] }))

const visivel = computed({
  get: () => contrato.value !== null,
  set: (v) => {
    if (!v) contrato.value = null
  },
})

const emAberto = computed(() => (contrato.value ? mesesEmAberto(contrato.value, new Date()) : 0))
const total = computed(() => (contrato.value?.valorMensal ?? 0) * (meses.value ?? 0))
const novoVencimento = computed(() =>
  contrato.value && meses.value ? vencimentoDepoisDe(contrato.value, meses.value) : null,
)
const precisaAbrirCaixa = computed(() => meuCaixa.carregado.value && !meuCaixa.caixa.value)
const troco = computed(() =>
  forma.value === 'dinheiro' && recebido.value !== null ? calcularTroco(total.value, recebido.value) : null,
)
const recebidoInsuficiente = computed(
  () => forma.value === 'dinheiro' && recebido.value !== null && troco.value === null,
)
const podeConfirmar = computed(
  () => !!meuCaixa.caixa.value && !!forma.value && !!meses.value && !recebidoInsuficiente.value,
)

// Ao abrir: sugere quitar os meses em aberto (ou 1) e consulta o caixa do operador.
watch(contrato, async (atual) => {
  erro.value = ''
  forma.value = null
  recebido.value = null
  fundoTroco.value = 0
  if (!atual) return
  meses.value = Math.min(Math.max(emAberto.value, 1), 12)
  try {
    await meuCaixa.carregar()
  } catch (e) {
    erro.value = mensagemDeErro(e)
  }
})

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

async function confirmar() {
  if (!contrato.value || !forma.value || !meses.value) return
  enviando.value = true
  try {
    const atualizado = await mensalistasApi.pagar(contrato.value.id, {
      meses: meses.value,
      formaPagamento: forma.value,
    })
    const detalhes = [formatarMoeda(total.value), NOMES_FORMA[forma.value], `vence em ${formatarData(atualizado.pagoAte)}`]
    if (troco.value) detalhes.push(`troco ${formatarMoeda(troco.value)}`)
    toast.add({ severity: 'success', summary: 'Mensalidade recebida', detail: detalhes.join(' — '), life: 5000 })
    contrato.value = null
    emit('pago', atualizado)
  } catch (e) {
    erro.value = mensagemDeErro(e)
    // O caixa pode ter sido fechado em outra tela.
    if (e instanceof ErroApi && e.status === 409) await meuCaixa.carregar().catch(() => {})
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <Dialog
    v-model:visible="visivel"
    modal
    header="Receber mensalidade"
    :style="{ width: '32rem' }"
    :breakpoints="{ '575px': '95vw' }"
    :draggable="false"
  >
    <div v-if="contrato" class="conteudo">
      <dl class="dados">
        <dt>Cliente</dt>
        <dd>{{ contrato.cliente.nome }}</dd>
        <dt>Mensalidade</dt>
        <dd>{{ formatarMoeda(contrato.valorMensal) }}</dd>
        <dt>Vencimento atual</dt>
        <dd>
          {{ formatarData(contrato.pagoAte) }}
          <span v-if="emAberto" class="texto-alerta"> · {{ emAberto }} mês(es) em aberto</span>
        </dd>
      </dl>

      <div class="linha-campo">
        <div class="campo">
          <label for="mensalidade-meses">Meses a pagar</label>
          <InputNumber v-model="meses" input-id="mensalidade-meses" :min="1" :max="12" show-buttons fluid />
        </div>
        <div class="campo">
          <span class="rotulo-campo">Novo vencimento</span>
          <strong class="novo-vencimento">{{ novoVencimento ? formatarData(novoVencimento.toISOString()) : '—' }}</strong>
        </div>
      </div>

      <div class="valor">
        <span class="texto-suave">Valor a receber</span>
        <strong>{{ formatarMoeda(total) }}</strong>
      </div>

      <div v-if="precisaAbrirCaixa" class="abrir-caixa">
        <Message severity="warn" :closable="false">
          Seu caixa está fechado. Abra o caixa para receber a mensalidade.
        </Message>
        <div class="linha-campo">
          <div class="campo">
            <label for="mensalidade-fundo">Fundo de troco</label>
            <InputNumber v-model="fundoTroco" input-id="mensalidade-fundo" mode="currency" currency="BRL" locale="pt-BR" :min="0" :max="100000" fluid />
          </div>
          <Button label="Abrir caixa" icon="pi pi-lock-open" :loading="abrindoCaixa" @click="abrirCaixa" />
        </div>
      </div>

      <div v-else class="pagamento">
        <span id="mensalidade-forma" class="rotulo-campo">Forma de pagamento</span>
        <SelectButton
          v-model="forma"
          :options="opcoesForma"
          option-label="rotulo"
          option-value="valor"
          aria-labelledby="mensalidade-forma"
          class="formas"
        >
          <template #option="{ option }">
            <i :class="option.icone" aria-hidden="true" />
            <span>{{ option.rotulo }}</span>
          </template>
        </SelectButton>

        <div v-if="forma === 'dinheiro'" class="linha-campo">
          <div class="campo">
            <label for="mensalidade-recebido">Valor recebido <small class="texto-suave">(opcional)</small></label>
            <InputNumber
              v-model="recebido"
              input-id="mensalidade-recebido"
              mode="currency"
              currency="BRL"
              locale="pt-BR"
              :min="0"
              :max="1000000"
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
      <Button label="Cancelar" severity="secondary" text @click="visivel = false" />
      <Button
        :label="`Receber · ${formatarMoeda(total)}`"
        icon="pi pi-check"
        :loading="enviando"
        :disabled="!podeConfirmar"
        @click="confirmar"
      />
    </template>
  </Dialog>
</template>

<style scoped>
.conteudo {
  display: flex;
  flex-direction: column;
  gap: 1rem;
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
.texto-alerta {
  color: var(--p-red-500);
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
.novo-vencimento {
  padding: 0.5rem 0;
  font-size: 1.125rem;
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
</style>
