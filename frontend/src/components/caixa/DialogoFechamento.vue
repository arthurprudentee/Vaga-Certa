<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import Tag from 'primevue/tag'
import Textarea from 'primevue/textarea'
import { useToast } from 'primevue/usetoast'
import { computed, ref, watch } from 'vue'
import { useMeuCaixa } from '../../composables/useMeuCaixa'
import { mensagemDeErro } from '../../services/api'
import { caixasApi } from '../../services/recursos'
import { useAuthStore } from '../../stores/auth'
import type { TurnoCaixa } from '../../types'
import { calcularDiferenca, COR_DIFERENCA, situacaoDaDiferenca } from '../../utils/caixa'
import { formatarDataHora, formatarMoeda } from '../../utils/formatacao'
import { NOMES_FORMA } from '../../utils/rotulos'

/** Caixa aberto a fechar; `null` fecha o diálogo. */
const caixa = defineModel<TurnoCaixa | null>('caixa', { required: true })
const emit = defineEmits<{ fechado: [TurnoCaixa] }>()

const auth = useAuthStore()
const toast = useToast()
const meuCaixa = useMeuCaixa()

const atual = ref<TurnoCaixa | null>(null)
const contado = ref<number | null>(null)
const observacoes = ref('')
const erro = ref('')
const enviando = ref(false)

const visivel = computed({
  get: () => caixa.value !== null,
  set: (v) => {
    if (!v) caixa.value = null
  },
})

const deOutroOperador = computed(() => !!atual.value && atual.value.operador.id !== auth.usuario?.id)

// Ao abrir, busca os totais mais recentes (outras saídas podem ter entrado).
watch(caixa, async (c) => {
  atual.value = c
  contado.value = null
  observacoes.value = ''
  erro.value = ''
  if (!c) return
  try {
    atual.value = await caixasApi.obter(c.id)
  } catch (e) {
    erro.value = mensagemDeErro(e)
  }
})

const diferenca = computed(() =>
  atual.value && contado.value !== null ? calcularDiferenca(atual.value.totais.dinheiroEsperado, contado.value) : null,
)
const situacao = computed(() => (diferenca.value === null ? null : situacaoDaDiferenca(diferenca.value)))
const textoDiferenca = computed(() => {
  if (diferenca.value === null || !situacao.value) return ''
  if (situacao.value === 'confere') return 'Confere'
  const rotulo = situacao.value === 'sobra' ? 'Sobra' : 'Falta'
  return `${rotulo} de ${formatarMoeda(Math.abs(diferenca.value))}`
})

async function fechar() {
  if (!atual.value || contado.value === null) return
  enviando.value = true
  try {
    const dados = {
      dinheiroContado: contado.value,
      ...(observacoes.value.trim() && { observacoes: observacoes.value.trim() }),
    }
    const fechado = await caixasApi.fechar(atual.value.id, dados)
    if (!deOutroOperador.value) await meuCaixa.carregar()
    toast.add({
      severity: situacao.value === 'falta' ? 'warn' : 'success',
      summary: 'Caixa fechado',
      detail: `Recebido ${formatarMoeda(fechado.totais.recebido)} · ${textoDiferenca.value}`,
      life: 6000,
    })
    caixa.value = null
    emit('fechado', fechado)
  } catch (e) {
    erro.value = mensagemDeErro(e)
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <Dialog
    v-model:visible="visivel"
    modal
    :header="deOutroOperador ? `Fechar caixa de ${atual?.operador.nome}` : 'Fechar caixa'"
    :style="{ width: '30rem' }"
    :breakpoints="{ '575px': '95vw' }"
    :draggable="false"
  >
    <div v-if="atual" class="conteudo">
      <p class="texto-suave aberto-em">Aberto em {{ formatarDataHora(atual.abertoEm) }}</p>

      <dl class="dados">
        <template v-for="f in atual.totais.porForma" :key="f.forma">
          <dt>{{ NOMES_FORMA[f.forma] }} <small class="texto-suave">({{ f.saidas }})</small></dt>
          <dd>{{ formatarMoeda(f.total) }}</dd>
        </template>
        <dt class="total">Total recebido</dt>
        <dd class="total">{{ formatarMoeda(atual.totais.recebido) }}</dd>
        <template v-if="atual.totais.mensalidades.saidas">
          <dt class="texto-suave">Inclui {{ atual.totais.mensalidades.saidas }} mensalidade(s)</dt>
          <dd class="texto-suave">{{ formatarMoeda(atual.totais.mensalidades.total) }}</dd>
        </template>
      </dl>

      <div class="gaveta">
        <div class="linha">
          <span class="texto-suave">Fundo de troco</span>
          <span>{{ formatarMoeda(atual.fundoTroco) }}</span>
        </div>
        <div class="linha">
          <span class="texto-suave">+ Recebido em dinheiro</span>
          <span>{{ formatarMoeda(atual.totais.porForma.find((f) => f.forma === 'dinheiro')?.total ?? 0) }}</span>
        </div>
        <div class="linha esperado">
          <span>Dinheiro esperado na gaveta</span>
          <strong>{{ formatarMoeda(atual.totais.dinheiroEsperado) }}</strong>
        </div>
      </div>

      <div class="campo">
        <label for="fechamento-contado">Dinheiro contado na gaveta</label>
        <InputNumber
          v-model="contado"
          input-id="fechamento-contado"
          mode="currency"
          currency="BRL"
          locale="pt-BR"
          :min="0"
          :max="1000000"
          fluid
          autofocus
        />
        <small class="texto-suave">Conte todo o dinheiro, incluindo o fundo de troco.</small>
      </div>

      <div v-if="situacao" class="resultado" aria-live="polite">
        <Tag :value="textoDiferenca" :severity="COR_DIFERENCA[situacao]" />
      </div>

      <div class="campo">
        <label for="fechamento-obs">
          Observações
          <small class="texto-suave">{{ situacao && situacao !== 'confere' ? '(explique a diferença)' : '(opcional)' }}</small>
        </label>
        <Textarea id="fechamento-obs" v-model="observacoes" rows="2" maxlength="500" auto-resize fluid />
      </div>

      <Message v-if="erro" severity="error" :closable="false">{{ erro }}</Message>
    </div>

    <template #footer>
      <Button label="Voltar" severity="secondary" text :disabled="enviando" @click="visivel = false" />
      <Button
        label="Fechar caixa"
        icon="pi pi-lock"
        :loading="enviando"
        :disabled="contado === null || !atual"
        @click="fechar"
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
.aberto-em {
  margin: 0;
  font-size: 0.875rem;
}
.dados {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.375rem 1rem;
  margin: 0;
}
.dados dd {
  margin: 0;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.dados .total {
  padding-top: 0.375rem;
  border-top: 1px solid var(--vc-borda);
  font-weight: 600;
}
.gaveta {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  padding: 0.75rem 1rem;
  border-radius: var(--vc-raio-sm);
  background: var(--vc-hover);
}
.linha {
  display: flex;
  justify-content: space-between;
  font-variant-numeric: tabular-nums;
}
.esperado strong {
  color: var(--p-primary-color);
  font-size: 1.125rem;
}
.campo {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}
.campo label {
  font-size: 0.8125rem;
  color: var(--vc-texto-suave);
}
.resultado {
  display: flex;
  justify-content: center;
}
.resultado :deep(.p-tag) {
  font-size: 1rem;
  padding: 0.375rem 0.875rem;
}
</style>
