<script setup lang="ts">
import Button from 'primevue/button'
import Card from 'primevue/card'
import Message from 'primevue/message'
import Skeleton from 'primevue/skeleton'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import DialogoCliente from '../components/cadastros/DialogoCliente.vue'
import DialogoVeiculo from '../components/cadastros/DialogoVeiculo.vue'
import DialogoContrato from '../components/mensalistas/DialogoContrato.vue'
import Tag from 'primevue/tag'
import { mensagemDeErro } from '../services/api'
import { clientesApi, mensalistasApi, veiculosApi } from '../services/recursos'
import { useAuthStore } from '../stores/auth'
import type { ClienteDetalhado, ContratoMensalista, Veiculo, VeiculoDetalhado } from '../types'
import {
  formatarCpf,
  formatarDataHora,
  formatarMoeda,
  formatarPlaca,
  formatarTelefone,
} from '../utils/formatacao'
import { COR_SITUACAO, formatarData, NOMES_SITUACAO } from '../utils/mensalistas'
import { NOMES_TIPO } from '../utils/rotulos'
import IconeVeiculo from '../components/IconeVeiculo.vue'

const props = defineProps<{ id: string }>()

const router = useRouter()
const auth = useAuthStore()
const toast = useToast()
const confirm = useConfirm()

const cliente = ref<ClienteDetalhado | null>(null)
const erro = ref('')
const editarAberto = ref(false)
const veiculoAberto = ref(false)
const veiculoEmEdicao = ref<VeiculoDetalhado | null>(null)
const contratos = ref<ContratoMensalista[]>([])
const contratoAberto = ref(false)
/** O contrato ativo, se houver (a API devolve o ativo primeiro). */
const contratoAtivo = computed(() => contratos.value.find((c) => c.situacao !== 'encerrado') ?? null)

const dono = computed(() =>
  cliente.value
    ? { id: cliente.value.id, nome: cliente.value.nome, cpf: cliente.value.cpf }
    : null,
)

async function carregar() {
  try {
    ;[cliente.value, contratos.value] = await Promise.all([
      clientesApi.obter(props.id),
      mensalistasApi.doCliente(props.id).catch(() => []),
    ])
    erro.value = ''
  } catch (e) {
    erro.value = mensagemDeErro(e)
  }
}
onMounted(carregar)

function novoVeiculo() {
  veiculoEmEdicao.value = null
  veiculoAberto.value = true
}

function editarVeiculo(v: Veiculo) {
  if (!cliente.value) return
  const { id, nome, cpf, telefone } = cliente.value
  veiculoEmEdicao.value = { ...v, cliente: { id, nome, cpf, telefone } }
  veiculoAberto.value = true
}

function excluirVeiculo(v: Veiculo) {
  confirm.require({
    header: 'Excluir veículo?',
    message: `O veículo ${formatarPlaca(v.placa)} será excluído. Veículos com histórico de estacionamento não podem ser excluídos.`,
    icon: 'pi pi-trash',
    acceptProps: { label: 'Excluir', severity: 'danger' },
    rejectProps: { label: 'Voltar', severity: 'secondary', outlined: true },
    accept: async () => {
      try {
        await veiculosApi.remover(v.id)
        toast.add({ severity: 'success', summary: 'Veículo excluído', life: 3000 })
        await carregar()
      } catch (e) {
        toast.add({ severity: 'error', summary: 'Não foi possível excluir', detail: mensagemDeErro(e), life: 6000 })
      }
    },
  })
}

function excluirCliente() {
  const atual = cliente.value
  if (!atual) return
  confirm.require({
    header: 'Excluir cliente?',
    message: `${atual.nome} será excluído. Só é possível excluir clientes sem veículos.`,
    icon: 'pi pi-trash',
    acceptProps: { label: 'Excluir', severity: 'danger' },
    rejectProps: { label: 'Voltar', severity: 'secondary', outlined: true },
    accept: async () => {
      try {
        await clientesApi.remover(atual.id)
        toast.add({ severity: 'success', summary: 'Cliente excluído', life: 3000 })
        await router.replace({ name: 'clientes' })
      } catch (e) {
        toast.add({ severity: 'error', summary: 'Não foi possível excluir', detail: mensagemDeErro(e), life: 6000 })
      }
    },
  })
}
</script>

<template>
  <div class="tela">
    <RouterLink :to="{ name: 'clientes' }" class="voltar">
      <i class="pi pi-arrow-left" aria-hidden="true" /> Clientes
    </RouterLink>

    <Message v-if="erro" severity="error" :closable="false">{{ erro }}</Message>

    <Card v-if="!cliente && !erro">
      <template #content>
        <Skeleton width="40%" height="1.75rem" class="mb" />
        <Skeleton width="70%" />
      </template>
    </Card>

    <template v-if="cliente">
      <Card>
        <template #title>
          <div class="cabecalho">
            <h2>{{ cliente.nome }}</h2>
            <div class="acoes">
              <Button label="Editar" icon="pi pi-pencil" severity="secondary" outlined size="small" @click="editarAberto = true" />
              <Button
                v-if="auth.ehAdmin"
                label="Excluir"
                icon="pi pi-trash"
                severity="danger"
                text
                size="small"
                @click="excluirCliente"
              />
            </div>
          </div>
        </template>
        <template #content>
          <dl class="dados">
            <div><dt>CPF</dt><dd>{{ formatarCpf(cliente.cpf) }}</dd></div>
            <div><dt>Telefone</dt><dd>{{ formatarTelefone(cliente.telefone) }}</dd></div>
            <div><dt>Email</dt><dd>{{ cliente.email ?? '—' }}</dd></div>
            <div><dt>Cliente desde</dt><dd>{{ formatarDataHora(cliente.criadoEm) }}</dd></div>
          </dl>
        </template>
      </Card>

      <Card>
        <template #title>
          <div class="cabecalho">
            <h2>Veículos ({{ cliente.veiculos.length }})</h2>
            <Button label="Adicionar veículo" icon="pi pi-plus" size="small" @click="novoVeiculo" />
          </div>
        </template>
        <template #content>
          <p v-if="cliente.veiculos.length === 0" class="texto-suave">Nenhum veículo cadastrado.</p>
          <ul v-else class="veiculos">
            <li v-for="v in cliente.veiculos" :key="v.id" class="veiculo">
              <div class="veiculo-dados">
                <strong class="placa-veiculo">{{ formatarPlaca(v.placa) }}</strong>
                <span class="texto-suave">
                  <IconeVeiculo :tipo="v.tipo" class="icone-tipo" />{{ NOMES_TIPO[v.tipo] }}<template v-if="v.modelo"> · {{ v.modelo }}</template><template v-if="v.cor"> · {{ v.cor }}</template>
                </span>
              </div>
              <div class="acoes">
                <Button icon="pi pi-pencil" text rounded severity="secondary" :aria-label="`Editar ${v.placa}`" @click="editarVeiculo(v)" />
                <Button
                  v-if="auth.ehAdmin"
                  icon="pi pi-trash"
                  text
                  rounded
                  severity="danger"
                  :aria-label="`Excluir ${v.placa}`"
                  @click="excluirVeiculo(v)"
                />
              </div>
            </li>
          </ul>
        </template>
      </Card>

      <Card>
        <template #title>
          <div class="cabecalho">
            <h2>Mensalista</h2>
            <Button
              v-if="auth.ehAdmin && !contratoAtivo"
              label="Tornar mensalista"
              icon="pi pi-calendar-plus"
              size="small"
              :disabled="cliente.veiculos.length === 0"
              @click="contratoAberto = true"
            />
          </div>
        </template>
        <template #content>
          <div v-if="contratoAtivo" class="contrato">
            <Tag :value="NOMES_SITUACAO[contratoAtivo.situacao]" :severity="COR_SITUACAO[contratoAtivo.situacao]" />
            <span>
              {{ formatarMoeda(contratoAtivo.valorMensal) }}/mês · vence em {{ formatarData(contratoAtivo.pagoAte) }} ·
              {{ contratoAtivo.veiculos.map((v) => formatarPlaca(v.placa)).join(', ') }}
            </span>
            <RouterLink :to="{ name: 'mensalistas' }">Ver em Mensalistas</RouterLink>
          </div>
          <p v-else class="texto-suave">
            Não é mensalista.<template v-if="contratos.length"> {{ contratos.length }} contrato(s) encerrado(s).</template>
          </p>
        </template>
      </Card>

      <DialogoContrato
        v-model:visible="contratoAberto"
        :cliente-fixo="dono"
        @salvo="carregar"
      />
      <DialogoCliente v-model:visible="editarAberto" :cliente="cliente" @salvo="carregar" />
      <DialogoVeiculo
        v-model:visible="veiculoAberto"
        :veiculo="veiculoEmEdicao"
        :dono-fixo="veiculoEmEdicao ? null : dono"
        @salvo="carregar"
      />
    </template>
  </div>
</template>

<style scoped>
.tela {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: 56rem;
}
.voltar {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  color: var(--p-primary-color);
  text-decoration: none;
  font-weight: 500;
  width: fit-content;
}
.cabecalho {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.cabecalho h2 {
  font-size: 1.25rem;
}
.acoes {
  display: flex;
  gap: 0.25rem;
}
.dados {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 1rem;
  margin: 0;
}
.dados dt {
  color: var(--p-text-muted-color);
  font-size: 0.875rem;
}
.dados dd {
  margin: 0.125rem 0 0;
  font-weight: 500;
  word-break: break-word;
}
.veiculos {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
}
.veiculo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.625rem 0;
  border-bottom: 1px solid var(--vc-borda);
}
.veiculo:last-child {
  border-bottom: none;
}
.veiculo-dados {
  display: flex;
  flex-direction: column;
}
.mb {
  margin-bottom: 0.75rem;
}
</style>

<style scoped>
.contrato {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
}
</style>
