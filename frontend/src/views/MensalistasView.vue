<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Paginator from 'primevue/paginator'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import { ref, watch } from 'vue'
import DialogoContrato from '../components/mensalistas/DialogoContrato.vue'
import DialogoMensalidade from '../components/mensalistas/DialogoMensalidade.vue'
import { useTelaPequena } from '../composables/uteis'
import { useListaPaginada } from '../composables/useListaPaginada'
import { mensagemDeErro } from '../services/api'
import { mensalistasApi } from '../services/recursos'
import { useAuthStore } from '../stores/auth'
import type { ContratoComMensalidades, ContratoMensalista, SituacaoContrato } from '../types'
import { formatarDataHora, formatarMoeda, formatarPlaca } from '../utils/formatacao'
import { COR_SITUACAO, formatarData, NOMES_SITUACAO } from '../utils/mensalistas'
import { NOMES_FORMA } from '../utils/rotulos'

const auth = useAuthStore()
const toast = useToast()
const confirm = useConfirm()
const telaPequena = useTelaPequena()

/** `undefined` = todos os ativos. */
const situacao = ref<SituacaoContrato | undefined>(undefined)
const opcoesSituacao = [
  { rotulo: 'Todos os ativos', valor: undefined },
  { rotulo: 'Atrasados', valor: 'atrasado' },
  { rotulo: 'Na carência', valor: 'carencia' },
  { rotulo: 'Em dia', valor: 'em_dia' },
  { rotulo: 'Encerrados', valor: 'encerrado' },
]

const lista = useListaPaginada((p) =>
  mensalistasApi.listar({ ...p, ...(situacao.value && { situacao: situacao.value }) }),
)
const { itens, total, pagina, porPagina, busca, carregando, erro } = lista
watch(situacao, () => lista.irParaPagina(1))

const contratoAberto = ref(false)
const contratoEmEdicao = ref<ContratoMensalista | null>(null)
const aReceber = ref<ContratoMensalista | null>(null)
const detalhe = ref<ContratoComMensalidades | null>(null)
const erroDetalhe = ref('')

const placas = (c: ContratoMensalista) => c.veiculos.map((v) => formatarPlaca(v.placa)).join(', ')

function novoContrato() {
  contratoEmEdicao.value = null
  contratoAberto.value = true
}

function editar(c: ContratoMensalista) {
  contratoEmEdicao.value = c
  contratoAberto.value = true
}

async function abrirDetalhe(c: ContratoMensalista) {
  erroDetalhe.value = ''
  try {
    detalhe.value = await mensalistasApi.obter(c.id)
  } catch (e) {
    toast.add({ severity: 'error', summary: 'Não foi possível abrir', detail: mensagemDeErro(e), life: 6000 })
  }
}

/** Depois de salvar, pagar ou encerrar: atualiza a lista e o detalhe aberto. */
async function atualizar(c?: ContratoMensalista) {
  await lista.carregar()
  if (detalhe.value && (!c || c.id === detalhe.value.id)) {
    detalhe.value = await mensalistasApi.obter(detalhe.value.id).catch(() => null)
  }
}

function encerrar(c: ContratoMensalista) {
  confirm.require({
    header: 'Encerrar contrato?',
    message: `O contrato de ${c.cliente.nome} será encerrado: os veículos passam a pagar como avulsos. Os pagamentos já feitos continuam no histórico.`,
    icon: 'pi pi-exclamation-triangle',
    acceptProps: { label: 'Encerrar', severity: 'danger' },
    rejectProps: { label: 'Voltar', severity: 'secondary', outlined: true },
    accept: async () => {
      try {
        await mensalistasApi.encerrar(c.id)
        toast.add({ severity: 'info', summary: 'Contrato encerrado', detail: c.cliente.nome, life: 4000 })
        await atualizar(c)
      } catch (e) {
        erroDetalhe.value = mensagemDeErro(e)
        toast.add({ severity: 'error', summary: 'Não foi possível encerrar', detail: mensagemDeErro(e), life: 6000 })
      }
    },
  })
}
</script>

<template>
  <div class="tela">
    <div class="barra">
      <IconField class="busca">
        <InputIcon class="pi pi-search" />
        <InputText v-model="busca" placeholder="Buscar por cliente ou placa" fluid />
      </IconField>
      <Select
        v-model="situacao"
        :options="opcoesSituacao"
        option-label="rotulo"
        option-value="valor"
        aria-label="Situação"
        class="filtro"
      />
      <Button v-if="auth.ehAdmin" label="Novo mensalista" icon="pi pi-plus" @click="novoContrato" />
    </div>

    <Message v-if="erro" severity="error" :closable="false">{{ erro }}</Message>

    <!-- Celular: cartões -->
    <div v-if="telaPequena" class="cartoes">
      <p v-if="!carregando && itens.length === 0" class="texto-suave vazio">Nenhum mensalista encontrado.</p>
      <div v-for="c in itens" :key="c.id" class="cartao">
        <button type="button" class="cartao-corpo" @click="abrirDetalhe(c)">
          <span class="cartao-topo">
            <strong>{{ c.cliente.nome }}</strong>
            <Tag :value="NOMES_SITUACAO[c.situacao]" :severity="COR_SITUACAO[c.situacao]" />
          </span>
          <span class="texto-suave">{{ placas(c) }}</span>
          <span class="texto-suave">
            {{ formatarMoeda(c.valorMensal) }}/mês · vence {{ formatarData(c.pagoAte) }}
          </span>
        </button>
        <Button
          v-if="c.situacao !== 'encerrado'"
          label="Receber"
          icon="pi pi-wallet"
          size="small"
          outlined
          @click="aReceber = c"
        />
      </div>
    </div>

    <!-- Computador: tabela -->
    <DataTable
      v-else
      :value="itens"
      :loading="carregando"
      data-key="id"
      striped-rows
      size="small"
      row-hover
      class="tabela-clicavel"
      @row-click="(e) => abrirDetalhe(e.data as ContratoMensalista)"
    >
      <template #empty>Nenhum mensalista encontrado.</template>
      <Column field="cliente.nome" header="Cliente" />
      <Column header="Veículos">
        <template #body="{ data }">{{ placas(data as ContratoMensalista) }}</template>
      </Column>
      <Column header="Mensalidade" class="coluna-numero">
        <template #body="{ data }">{{ formatarMoeda((data as ContratoMensalista).valorMensal) }}</template>
      </Column>
      <Column header="Vencimento">
        <template #body="{ data }">{{ formatarData((data as ContratoMensalista).pagoAte) }}</template>
      </Column>
      <Column header="Situação">
        <template #body="{ data }">
          <Tag
            :value="NOMES_SITUACAO[(data as ContratoMensalista).situacao]"
            :severity="COR_SITUACAO[(data as ContratoMensalista).situacao]"
          />
        </template>
      </Column>
      <Column style="width: 1%">
        <template #body="{ data }">
          <Button
            v-if="(data as ContratoMensalista).situacao !== 'encerrado'"
            label="Receber"
            icon="pi pi-wallet"
            size="small"
            text
            @click.stop="aReceber = data as ContratoMensalista"
          />
        </template>
      </Column>
    </DataTable>

    <Paginator
      v-if="total > porPagina"
      :first="(pagina - 1) * porPagina"
      :rows="porPagina"
      :total-records="total"
      :template="telaPequena ? 'PrevPageLink CurrentPageReport NextPageLink' : undefined"
      current-page-report-template="{currentPage} de {totalPages}"
      @page="(e) => lista.irParaPagina(e.page + 1)"
    />
    <p class="texto-suave rodape">{{ total }} contrato(s)</p>

    <!-- Detalhe do contrato -->
    <Dialog
      :visible="detalhe !== null"
      modal
      :header="detalhe ? `Mensalista · ${detalhe.cliente.nome}` : ''"
      :style="{ width: '40rem' }"
      :breakpoints="{ '575px': '95vw' }"
      :draggable="false"
      @update:visible="(v) => !v && (detalhe = null)"
    >
      <div v-if="detalhe" class="conteudo">
        <div class="cabecalho-detalhe">
          <Tag :value="NOMES_SITUACAO[detalhe.situacao]" :severity="COR_SITUACAO[detalhe.situacao]" />
          <RouterLink :to="{ name: 'cliente-detalhe', params: { id: detalhe.cliente.id } }" class="texto-suave">
            Ver cliente
          </RouterLink>
        </div>
        <dl class="dados">
          <dt>Veículos</dt>
          <dd>{{ placas(detalhe) || '—' }}</dd>
          <dt>Mensalidade</dt>
          <dd>{{ formatarMoeda(detalhe.valorMensal) }}</dd>
          <dt>Início</dt>
          <dd>{{ formatarData(detalhe.inicio) }}</dd>
          <dt>Vencimento</dt>
          <dd>{{ formatarData(detalhe.pagoAte) }} <small class="texto-suave">(carência de {{ detalhe.carenciaDias }} dia(s))</small></dd>
          <template v-if="detalhe.encerradoEm">
            <dt>Encerrado em</dt>
            <dd>{{ formatarDataHora(detalhe.encerradoEm) }}</dd>
          </template>
          <template v-if="detalhe.observacoes">
            <dt>Observações</dt>
            <dd>{{ detalhe.observacoes }}</dd>
          </template>
        </dl>

        <h3 class="subtitulo">Pagamentos</h3>
        <DataTable :value="detalhe.mensalidades" size="small" data-key="id">
          <template #empty>Nenhum pagamento ainda.</template>
          <Column header="Pago em">
            <template #body="{ data }">{{ formatarDataHora(data.pagoEm) }}</template>
          </Column>
          <Column header="Período">
            <template #body="{ data }">{{ formatarData(data.periodoInicio) }} a {{ formatarData(data.periodoFim) }}</template>
          </Column>
          <Column header="Valor" class="coluna-numero">
            <template #body="{ data }">{{ formatarMoeda(data.valor) }}</template>
          </Column>
          <Column header="Forma">
            <template #body="{ data }">{{ NOMES_FORMA[data.formaPagamento as keyof typeof NOMES_FORMA] }}</template>
          </Column>
          <Column field="operador.nome" header="Recebido por" />
        </DataTable>

        <Message v-if="erroDetalhe" severity="error" :closable="false">{{ erroDetalhe }}</Message>
      </div>

      <template #footer>
        <div v-if="detalhe" class="rodape-detalhe">
          <template v-if="auth.ehAdmin && detalhe.situacao !== 'encerrado'">
            <Button label="Encerrar" icon="pi pi-ban" severity="danger" text @click="encerrar(detalhe)" />
            <Button label="Editar" icon="pi pi-pencil" severity="secondary" outlined @click="editar(detalhe)" />
          </template>
          <Button
            v-if="detalhe.situacao !== 'encerrado'"
            label="Receber mensalidade"
            icon="pi pi-wallet"
            @click="aReceber = detalhe"
          />
        </div>
      </template>
    </Dialog>

    <DialogoContrato v-model:visible="contratoAberto" :contrato="contratoEmEdicao" @salvo="atualizar" />
    <DialogoMensalidade v-model:contrato="aReceber" @pago="atualizar" />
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
}
.busca {
  flex: 1;
  min-width: 14rem;
  max-width: 28rem;
}
.filtro {
  min-width: 11rem;
}
.barra > :deep(.p-button) {
  margin-left: auto;
}
.tabela-clicavel :deep(tbody tr) {
  cursor: pointer;
}
.cartoes {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.cartao {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.875rem 1rem;
  border: 1px solid var(--vc-borda);
  border-radius: var(--vc-raio-sm);
  background: var(--vc-cartao);
  box-shadow: var(--vc-sombra);
}
.cartao-corpo {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.cartao-topo {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
}
.vazio {
  text-align: center;
  padding: 2rem 0;
}
.rodape {
  margin: 0;
  font-size: 0.875rem;
}
.conteudo {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.cabecalho-detalhe {
  display: flex;
  justify-content: space-between;
  align-items: center;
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
.subtitulo {
  margin: 0.5rem 0 0;
  font-size: 1rem;
}
.rodape-detalhe {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.5rem;
  width: 100%;
}
@media (max-width: 768px) {
  .busca {
    max-width: none;
  }
  .barra > :deep(.p-button),
  .filtro {
    width: 100%;
    margin-left: 0;
  }
}
</style>
