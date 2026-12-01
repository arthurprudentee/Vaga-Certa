<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import { useToast } from 'primevue/usetoast'
import { computed, reactive, ref, watch } from 'vue'
import { mensagemDeErro } from '../../services/api'
import { clientesApi, type AlteracaoCliente } from '../../services/recursos'
import type { Cliente } from '../../types'
import { apenasDigitos, cpfValido } from '../../utils/documentos'
import { mascararCpf, mascararTelefone } from '../../utils/formatacao'

const visivel = defineModel<boolean>('visible', { required: true })
/** Cliente a editar; sem ele, o diálogo cria um novo. */
const props = defineProps<{ cliente?: Cliente | null }>()
const emit = defineEmits<{ salvo: [cliente: Cliente] }>()

const toast = useToast()
const form = reactive({ nome: '', cpf: '', telefone: '', email: '' })
const erro = ref('')
const salvando = ref(false)
const editando = computed(() => !!props.cliente)

watch(visivel, (aberto) => {
  if (!aberto) return
  erro.value = ''
  const c = props.cliente
  Object.assign(form, {
    nome: c?.nome ?? '',
    cpf: c ? mascararCpf(c.cpf) : '',
    telefone: c ? mascararTelefone(c.telefone) : '',
    email: c?.email ?? '',
  })
})

function validar(): string {
  if (form.nome.trim().length < 2) return 'Informe o nome (mínimo 2 letras)'
  if (!cpfValido(form.cpf)) return 'CPF inválido'
  if (!/^\d{10,11}$/.test(apenasDigitos(form.telefone))) return 'Telefone deve ter DDD + número'
  const email = form.email.trim()
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Email inválido'
  return ''
}

async function salvar() {
  erro.value = validar()
  if (erro.value) return
  salvando.value = true
  const dados = {
    nome: form.nome.trim(),
    cpf: apenasDigitos(form.cpf),
    telefone: apenasDigitos(form.telefone),
    email: form.email.trim(),
  }
  try {
    let salvo: Cliente
    if (props.cliente) {
      // Envia só o que mudou; email vazio apaga.
      const original = props.cliente
      const alteracao: AlteracaoCliente = {}
      if (dados.nome !== original.nome) alteracao.nome = dados.nome
      if (dados.cpf !== original.cpf) alteracao.cpf = dados.cpf
      if (dados.telefone !== original.telefone) alteracao.telefone = dados.telefone
      if (dados.email !== (original.email ?? '')) alteracao.email = dados.email || null
      salvo = Object.keys(alteracao).length
        ? await clientesApi.atualizar(original.id, alteracao)
        : original
    } else {
      salvo = await clientesApi.criar({
        nome: dados.nome,
        cpf: dados.cpf,
        telefone: dados.telefone,
        ...(dados.email && { email: dados.email }),
      })
    }
    toast.add({
      severity: 'success',
      summary: editando.value ? 'Cliente atualizado' : 'Cliente cadastrado',
      detail: salvo.nome,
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
    :header="editando ? 'Editar cliente' : 'Novo cliente'"
    :style="{ width: '30rem' }"
    :breakpoints="{ '575px': '95vw' }"
    :draggable="false"
  >
    <form id="form-cliente" class="formulario" novalidate @submit.prevent="salvar">
      <div class="campo">
        <label for="cliente-nome">Nome</label>
        <InputText id="cliente-nome" v-model="form.nome" autocomplete="off" fluid />
      </div>
      <div class="linha">
        <div class="campo">
          <label for="cliente-cpf">CPF</label>
          <InputText
            id="cliente-cpf"
            :model-value="form.cpf"
            inputmode="numeric"
            placeholder="000.000.000-00"
            maxlength="14"
            autocomplete="off"
            fluid
            @update:model-value="(v) => (form.cpf = mascararCpf(v ?? ''))"
          />
        </div>
        <div class="campo">
          <label for="cliente-telefone">Telefone</label>
          <InputText
            id="cliente-telefone"
            :model-value="form.telefone"
            inputmode="tel"
            placeholder="(11) 98888-7777"
            maxlength="15"
            fluid
            @update:model-value="(v) => (form.telefone = mascararTelefone(v ?? ''))"
          />
        </div>
      </div>
      <div class="campo">
        <label for="cliente-email">Email <small class="texto-suave">(opcional)</small></label>
        <InputText id="cliente-email" v-model="form.email" type="email" autocomplete="off" fluid />
      </div>
      <Message v-if="erro" severity="error" :closable="false">{{ erro }}</Message>
    </form>

    <template #footer>
      <Button label="Cancelar" severity="secondary" text @click="visivel = false" />
      <Button type="submit" form="form-cliente" label="Salvar" icon="pi pi-check" :loading="salvando" />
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
</style>
