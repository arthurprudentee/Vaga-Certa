<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Password from 'primevue/password'
import SelectButton from 'primevue/selectbutton'
import Tag from 'primevue/tag'
import ToggleSwitch from 'primevue/toggleswitch'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, reactive, ref } from 'vue'
import { useTelaPequena } from '../../composables/uteis'
import { mensagemDeErro } from '../../services/api'
import { usuariosApi, type AlteracaoUsuario } from '../../services/recursos'
import { useAuthStore } from '../../stores/auth'
import type { PapelUsuario, Usuario } from '../../types'
import { formatarDataHora, NOMES_PAPEL } from '../../utils/formatacao'

const auth = useAuthStore()
const toast = useToast()
const telaPequena = useTelaPequena()

const usuarios = ref<Usuario[]>([])
const carregando = ref(true)
const erro = ref('')

const opcoesPapel = [
  { label: 'Porteiro', value: 'porteiro' },
  { label: 'Administrador', value: 'administrador' },
]

/** Ativos primeiro, depois por nome. */
const ordenados = computed(() =>
  [...usuarios.value].sort(
    (a, b) => Number(b.ativo) - Number(a.ativo) || a.nome.localeCompare(b.nome, 'pt-BR'),
  ),
)

async function carregar() {
  try {
    usuarios.value = await usuariosApi.listar()
    erro.value = ''
  } catch (e) {
    erro.value = mensagemDeErro(e)
  } finally {
    carregando.value = false
  }
}
onMounted(carregar)

// ---------- Diálogo ----------
const dialogo = reactive({
  aberto: false,
  usuario: null as Usuario | null,
  nome: '',
  email: '',
  senha: '',
  papel: 'porteiro' as PapelUsuario,
  ativo: true,
  erro: '',
  salvando: false,
})
const ehVoceMesmo = computed(() => dialogo.usuario?.id === auth.usuario?.id)

function abrir(usuario: Usuario | null) {
  Object.assign(dialogo, {
    aberto: true,
    usuario,
    nome: usuario?.nome ?? '',
    email: usuario?.email ?? '',
    senha: '',
    papel: usuario?.papel ?? 'porteiro',
    ativo: usuario?.ativo ?? true,
    erro: '',
  })
}

async function salvar() {
  dialogo.erro = ''
  const nome = dialogo.nome.trim()
  if (nome.length < 2) return void (dialogo.erro = 'Informe o nome')
  const original = dialogo.usuario
  if (!original && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dialogo.email.trim())) {
    return void (dialogo.erro = 'Email inválido')
  }
  if ((!original || dialogo.senha) && dialogo.senha.length < 8) {
    return void (dialogo.erro = 'A senha deve ter pelo menos 8 caracteres')
  }

  dialogo.salvando = true
  try {
    if (original) {
      const alteracao: AlteracaoUsuario = {}
      if (nome !== original.nome) alteracao.nome = nome
      if (dialogo.senha) alteracao.senha = dialogo.senha
      if (dialogo.papel !== original.papel) alteracao.papel = dialogo.papel
      if (dialogo.ativo !== original.ativo) alteracao.ativo = dialogo.ativo
      if (Object.keys(alteracao).length) await usuariosApi.atualizar(original.id, alteracao)
      // Mudou o próprio nome: atualiza o cabeçalho.
      if (ehVoceMesmo.value) await auth.validarSessao()
    } else {
      await usuariosApi.criar({
        nome,
        email: dialogo.email.trim().toLowerCase(),
        senha: dialogo.senha,
        papel: dialogo.papel,
      })
    }
    toast.add({
      severity: 'success',
      summary: original ? 'Usuário atualizado' : 'Usuário criado',
      detail: nome,
      life: 3000,
    })
    dialogo.aberto = false
    await carregar()
  } catch (e) {
    dialogo.erro = mensagemDeErro(e)
  } finally {
    dialogo.salvando = false
  }
}
</script>

<template>
  <div class="tela">
    <div class="barra">
      <p class="texto-suave">
        Porteiros registram entradas, saídas e cadastros. Administradores também gerenciam vagas,
        preços, usuários e podem cancelar entradas e excluir cadastros.
      </p>
      <Button label="Novo usuário" icon="pi pi-plus" @click="abrir(null)" />
    </div>

    <Message v-if="erro" severity="error" :closable="false">{{ erro }}</Message>

    <div v-if="telaPequena" class="cartoes">
      <button v-for="u in ordenados" :key="u.id" type="button" class="cartao" :class="{ inativo: !u.ativo }" @click="abrir(u)">
        <span class="cartao-topo">
          <strong>{{ u.nome }}</strong>
          <Tag :value="NOMES_PAPEL[u.papel]" :severity="u.papel === 'administrador' ? 'info' : 'secondary'" />
        </span>
        <span class="texto-suave">{{ u.email }}</span>
        <Tag v-if="!u.ativo" value="Desativado" severity="danger" class="tag-inativo" />
      </button>
    </div>

    <DataTable v-else :value="ordenados" :loading="carregando" data-key="id" size="small" :row-class="(u: Usuario) => (u.ativo ? '' : 'inativo')">
      <Column header="Nome">
        <template #body="{ data }">
          {{ (data as Usuario).nome }}
          <small v-if="(data as Usuario).id === auth.usuario?.id" class="texto-suave">(você)</small>
        </template>
      </Column>
      <Column field="email" header="Email" />
      <Column header="Papel">
        <template #body="{ data }">
          <Tag :value="NOMES_PAPEL[(data as Usuario).papel]" :severity="(data as Usuario).papel === 'administrador' ? 'info' : 'secondary'" />
        </template>
      </Column>
      <Column header="Situação">
        <template #body="{ data }">
          <Tag :value="(data as Usuario).ativo ? 'Ativo' : 'Desativado'" :severity="(data as Usuario).ativo ? 'success' : 'danger'" />
        </template>
      </Column>
      <Column header="Criado em">
        <template #body="{ data }">{{ formatarDataHora((data as Usuario).criadoEm) }}</template>
      </Column>
      <Column style="width: 1%">
        <template #body="{ data }">
          <Button icon="pi pi-pencil" text rounded severity="secondary" :aria-label="`Editar ${(data as Usuario).nome}`" @click="abrir(data as Usuario)" />
        </template>
      </Column>
    </DataTable>

    <Dialog
      v-model:visible="dialogo.aberto"
      modal
      :header="dialogo.usuario ? 'Editar usuário' : 'Novo usuário'"
      :style="{ width: '28rem' }"
      :breakpoints="{ '575px': '95vw' }"
      :draggable="false"
    >
      <form id="form-usuario" class="formulario" novalidate @submit.prevent="salvar">
        <div class="campo">
          <label for="usuario-nome">Nome</label>
          <InputText id="usuario-nome" v-model="dialogo.nome" autocomplete="off" fluid />
        </div>
        <div class="campo">
          <label for="usuario-email">Email</label>
          <InputText
            id="usuario-email"
            v-model="dialogo.email"
            type="email"
            autocomplete="off"
            :disabled="!!dialogo.usuario"
            fluid
          />
          <small v-if="dialogo.usuario" class="texto-suave">O email não pode ser alterado.</small>
        </div>
        <div class="campo">
          <label for="usuario-senha">
            {{ dialogo.usuario ? 'Nova senha' : 'Senha' }}
            <small v-if="dialogo.usuario" class="texto-suave">(deixe em branco para manter)</small>
          </label>
          <Password
            v-model="dialogo.senha"
            input-id="usuario-senha"
            :feedback="false"
            toggle-mask
            autocomplete="new-password"
            fluid
          />
        </div>
        <div class="campo">
          <label>Papel</label>
          <SelectButton
            v-model="dialogo.papel"
            :options="opcoesPapel"
            option-label="label"
            option-value="value"
            :allow-empty="false"
            :disabled="ehVoceMesmo"
          />
        </div>
        <div v-if="dialogo.usuario" class="campo linha">
          <ToggleSwitch v-model="dialogo.ativo" input-id="usuario-ativo" :disabled="ehVoceMesmo" />
          <label for="usuario-ativo">Ativo (pode entrar no sistema)</label>
        </div>
        <Message v-if="ehVoceMesmo" severity="info" :closable="false">
          Você não pode desativar a si mesmo nem remover seu próprio papel de administrador.
        </Message>
        <Message v-if="dialogo.erro" severity="error" :closable="false">{{ dialogo.erro }}</Message>
      </form>
      <template #footer>
        <Button label="Cancelar" severity="secondary" text @click="dialogo.aberto = false" />
        <Button type="submit" form="form-usuario" label="Salvar" icon="pi pi-check" :loading="dialogo.salvando" />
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
.barra p {
  margin: 0;
  max-width: 40rem;
  font-size: 0.9rem;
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
.campo.linha {
  flex-direction: row;
  align-items: center;
  gap: 0.75rem;
}
:deep(tr.inativo) {
  opacity: 0.6;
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
  border-radius: var(--vc-raio-sm);
  background: var(--vc-cartao);
  box-shadow: var(--vc-sombra);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.cartao.inativo {
  opacity: 0.6;
}
.cartao-topo {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}
.tag-inativo {
  width: fit-content;
}
@media (max-width: 768px) {
  .barra > :deep(.p-button) {
    width: 100%;
  }
}
</style>
