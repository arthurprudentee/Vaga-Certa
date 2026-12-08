<script setup lang="ts">
import Button from 'primevue/button'
import Popover from 'primevue/popover'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { NOMES_PAPEL } from '../utils/formatacao'

/**
 * Círculo com as iniciais do usuário, no canto superior direito. Ao clicar, abre um
 * quadro com nome, e-mail, papel e o botão Sair.
 */
const auth = useAuthStore()
const router = useRouter()
const quadro = ref<InstanceType<typeof Popover> | null>(null)
const aberto = ref(false)

/** "Maria Souza" → "MS" */
const iniciais = computed(() =>
  (auth.usuario?.nome ?? '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase())
    .join(''),
)

function alternar(evento: Event) {
  quadro.value?.toggle(evento)
}

async function sair() {
  quadro.value?.hide()
  auth.logout()
  await router.push({ name: 'login' })
}
</script>

<template>
  <template v-if="auth.usuario">
    <button
      type="button"
      class="avatar avatar-botao"
      aria-haspopup="dialog"
      :aria-expanded="aberto"
      :aria-label="`Conta de ${auth.usuario.nome}`"
      :title="auth.usuario.nome"
      @click="alternar"
    >
      {{ iniciais }}
    </button>

    <Popover ref="quadro" class="menu-usuario" @show="aberto = true" @hide="aberto = false">
      <div class="conta">
        <span class="avatar avatar-grande" aria-hidden="true">{{ iniciais }}</span>
        <div class="conta-dados">
          <strong class="conta-nome">{{ auth.usuario.nome }}</strong>
          <span class="conta-email">{{ auth.usuario.email }}</span>
          <span class="conta-papel">{{ NOMES_PAPEL[auth.usuario.papel] }}</span>
        </div>
      </div>
      <Button
        label="Sair"
        icon="pi pi-sign-out"
        severity="secondary"
        outlined
        class="conta-sair"
        @click="sair"
      />
    </Popover>
  </template>
</template>

<style scoped>
.avatar {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--vc-hover);
  border: 1px solid var(--vc-borda);
  color: var(--vc-texto);
  font-weight: 600;
}
.avatar-botao {
  width: 2.25rem;
  height: 2.25rem;
  font: inherit;
  font-weight: 600;
  font-size: 0.85rem;
  cursor: pointer;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.avatar-botao:hover {
  border-color: var(--p-primary-color);
}
.avatar-botao:focus-visible,
.avatar-botao[aria-expanded='true'] {
  outline: none;
  border-color: var(--p-primary-color);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--p-primary-color) 25%, transparent);
}
</style>

<!-- O quadro é renderizado no <body>, fora do componente: estes estilos não são "scoped". -->
<style>
.menu-usuario .p-popover-content {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
  min-width: 15rem;
  max-width: 20rem;
}
.menu-usuario .conta {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.menu-usuario .avatar-grande {
  width: 2.75rem;
  height: 2.75rem;
  font-size: 1rem;
}
.menu-usuario .conta-dados {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.menu-usuario .conta-nome,
.menu-usuario .conta-email {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.menu-usuario .conta-email,
.menu-usuario .conta-papel {
  font-size: 0.8rem;
  color: var(--vc-texto-suave);
}
.menu-usuario .conta-sair {
  width: 100%;
}
</style>
