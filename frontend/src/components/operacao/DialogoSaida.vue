<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import Skeleton from 'primevue/skeleton'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import { computed, ref, watch } from 'vue'
import { mensagemDeErro } from '../../services/api'
import { registrosApi } from '../../services/recursos'
import { useAuthStore } from '../../stores/auth'
import type { PreviaSaida, RegistroDetalhado } from '../../types'
import {
  formatarDataHora,
  formatarDuracao,
  formatarMoeda,
  formatarPlaca,
} from '../../utils/formatacao'
import { NOMES_TIPO } from '../../utils/rotulos'
import IconeVeiculo from '../IconeVeiculo.vue'

/** Registro em aberto a encerrar; `null` fecha o diálogo. */
const registro = defineModel<RegistroDetalhado | null>('registro', { required: true })
const emit = defineEmits<{ concluido: [] }>()

const auth = useAuthStore()
const toast = useToast()
const confirm = useConfirm()

const previa = ref<PreviaSaida | null>(null)
const erro = ref('')
const enviando = ref(false)

const visivel = computed({
  get: () => registro.value !== null,
  set: (v) => {
    if (!v) registro.value = null
  },
})

// Ao abrir, busca o valor atual.
watch(registro, async (atual) => {
  previa.value = null
  erro.value = ''
  if (!atual) return
  try {
    previa.value = await registrosApi.previa(atual.id)
  } catch (e) {
    erro.value = mensagemDeErro(e)
  }
})

async function confirmarSaida() {
  if (!registro.value) return
  enviando.value = true
  try {
    const finalizado = await registrosApi.saida(registro.value.id)
    toast.add({
      severity: 'success',
      summary: 'Saída registrada',
      detail: `${formatarPlaca(finalizado.veiculo.placa)} — ${formatarMoeda(finalizado.valorCobrado ?? 0)}`,
      life: 5000,
    })
    registro.value = null
    emit('concluido')
  } catch (e) {
    erro.value = mensagemDeErro(e)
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
    :style="{ width: '28rem' }"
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
        <small v-if="previa?.valor === 0" class="texto-suave">Dentro da tolerância</small>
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
          :disabled="!previa"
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
.rodape {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.5rem;
  width: 100%;
}
</style>
