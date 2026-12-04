<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import DatePicker from 'primevue/datepicker'
import Message from 'primevue/message'
import Paginator from 'primevue/paginator'
import Skeleton from 'primevue/skeleton'
import { computed, ref, watch } from 'vue'
import IconeVeiculo from '../components/IconeVeiculo.vue'
import { useListaPaginada } from '../composables/useListaPaginada'
import { minutosDesde, useAtualizacaoPeriodica, useTelaPequena } from '../composables/uteis'
import { mensagemDeErro } from '../services/api'
import { caixaApi, historicoApi } from '../services/recursos'
import type { RegistroDetalhado, ResumoCaixa } from '../types'
import {
  formatarDataHora,
  formatarDuracao,
  formatarMoeda,
  formatarPlaca,
} from '../utils/formatacao'
import { intervaloDosDias } from '../utils/periodo'
import { NOMES_TIPO } from '../utils/rotulos'

const telaPequena = useTelaPequena()

/** [início, fim] do calendário; começa no dia de hoje. */
const periodo = ref<(Date | null)[] | null>([new Date()])
const resumo = ref<ResumoCaixa | null>(null)
const erro = ref('')

function intervalo(): { de: string; ate: string } | null {
  const [inicio, fim] = periodo.value ?? []
  const { de, ate } = intervaloDosDias(inicio, fim)
  return de && ate ? { de, ate } : null
}

async function carregarResumo() {
  const i = intervalo()
  if (!i) return
  try {
    resumo.value = await caixaApi.resumo(i.de, i.ate)
    erro.value = ''
  } catch (e) {
    erro.value = mensagemDeErro(e)
  }
}

// Saídas do período, da mais recente para a mais antiga.
const lancamentos = useListaPaginada((p) =>
  historicoApi.listar({
    pagina: p.pagina,
    porPagina: p.porPagina,
    status: 'finalizado',
    periodoPor: 'saida',
    ...(intervalo() ?? {}),
  }),
)
const { itens, total, pagina, porPagina, carregando } = lancamentos

function recarregar() {
  void carregarResumo()
  void lancamentos.carregar()
}

// O resumo se atualiza sozinho (outros porteiros registram saídas); a lista carrega
// ao abrir a tela e quando o período muda ou a pessoa clica em Atualizar.
useAtualizacaoPeriodica(carregarResumo, 30_000)

/** Calendário fechado com só um dia clicado → caixa daquele dia. */
function aoFecharCalendario() {
  const [inicio, fim] = periodo.value ?? []
  if (inicio && !fim && periodo.value!.length > 1) periodo.value = [inicio]
}

watch(periodo, (valor) => {
  // Durante a escolha do intervalo o calendário manda [início, null]; espera o fim.
  if (!valor?.[0] || (valor.length > 1 && !valor[1])) return
  resumo.value = null
  void carregarResumo()
  lancamentos.irParaPagina(1)
})

function irParaHoje() {
  periodo.value = [new Date()]
}

const ehHoje = computed(() => {
  const [inicio, fim] = periodo.value ?? []
  const hoje = new Date().toDateString()
  return inicio?.toDateString() === hoje && (!fim || fim.toDateString() === hoje)
})

const descricaoPeriodo = computed(() => {
  const [inicio, fim] = periodo.value ?? []
  if (!inicio) return ''
  if (ehHoje.value) return 'hoje'
  const dia = (d: Date) => d.toLocaleDateString('pt-BR')
  return fim && fim.toDateString() !== inicio.toDateString()
    ? `de ${dia(inicio)} a ${dia(fim)}`
    : `em ${dia(inicio)}`
})

/** Nome de quem registrou a saída (vem do resumo, agrupado por operador). */
const nomesOperadores = computed(
  () => new Map(resumo.value?.porOperador.map((o) => [o.usuarioId, o.nome]) ?? []),
)
function operador(r: RegistroDetalhado): string {
  return (r.usuarioSaidaId && nomesOperadores.value.get(r.usuarioSaidaId)) || '—'
}

function permanencia(r: RegistroDetalhado): string {
  return formatarDuracao(minutosDesde(r.entrada, new Date(r.saida!).getTime()))
}
</script>

<template>
  <div class="tela">
    <div class="filtros">
      <DatePicker
        v-model="periodo"
        selection-mode="range"
        :manual-input="false"
        date-format="dd/mm/yy"
        placeholder="Período"
        show-icon
        :max-date="new Date()"
        class="filtro-periodo"
        aria-label="Período do caixa"
        @hide="aoFecharCalendario"
      />
      <Button v-if="!ehHoje" label="Hoje" icon="pi pi-calendar" severity="secondary" outlined @click="irParaHoje" />
      <Button icon="pi pi-refresh" severity="secondary" text aria-label="Atualizar" title="Atualizar" @click="recarregar" />
    </div>

    <Message v-if="erro" severity="error" :closable="false">
      Não foi possível carregar o caixa: {{ erro }}
    </Message>

    <!-- Números principais -->
    <div class="cartoes-resumo">
      <div class="cartao-resumo destaque">
        <span class="rotulo">Recebido {{ descricaoPeriodo }}</span>
        <Skeleton v-if="!resumo" width="9rem" height="2.25rem" />
        <strong v-else class="valor-grande">{{ formatarMoeda(resumo.totalRecebido) }}</strong>
      </div>
      <div class="cartao-resumo">
        <span class="rotulo">Saídas</span>
        <Skeleton v-if="!resumo" width="4rem" height="2.25rem" />
        <template v-else>
          <strong class="valor-grande">{{ resumo.saidas }}</strong>
          <small v-if="resumo.saidasSemCobranca" class="texto-suave">
            {{ resumo.saidasSemCobranca }} na tolerância (sem cobrança)
          </small>
        </template>
      </div>
      <div class="cartao-resumo">
        <span class="rotulo">Ticket médio</span>
        <Skeleton v-if="!resumo" width="6rem" height="2.25rem" />
        <template v-else>
          <strong class="valor-grande">{{ formatarMoeda(resumo.ticketMedio) }}</strong>
          <small class="texto-suave">por saída cobrada</small>
        </template>
      </div>
      <div class="cartao-resumo aberto">
        <span class="rotulo">Estacionados agora</span>
        <Skeleton v-if="!resumo" width="6rem" height="2.25rem" />
        <template v-else>
          <strong class="valor-grande">{{ formatarMoeda(resumo.emAberto.valorEstimado) }}</strong>
          <small class="texto-suave">
            a receber de {{ resumo.emAberto.veiculos }} veículo(s) se saíssem agora
          </small>
        </template>
      </div>
    </div>

    <p v-if="resumo?.cancelamentos" class="texto-suave aviso">
      <i class="pi pi-info-circle" aria-hidden="true" />
      {{ resumo.cancelamentos }} entrada(s) cancelada(s) no período, sem cobrança.
    </p>

    <!-- Divisão do valor recebido -->
    <div class="divisoes">
      <section class="painel-tabela">
        <h2>Por tipo de veículo</h2>
        <DataTable :value="resumo?.porTipo ?? []" :loading="!resumo && !erro" data-key="tipo" size="small">
          <Column header="Tipo">
            <template #body="{ data }">
              <IconeVeiculo :tipo="data.tipo" class="icone-tipo" />{{ NOMES_TIPO[(data as ResumoCaixa['porTipo'][number]).tipo] }}
            </template>
          </Column>
          <Column field="saidas" header="Saídas" class="coluna-numero" />
          <Column header="Recebido" class="coluna-numero">
            <template #body="{ data }">{{ formatarMoeda((data as ResumoCaixa['porTipo'][number]).total) }}</template>
          </Column>
        </DataTable>
      </section>

      <section class="painel-tabela">
        <h2>Por operador</h2>
        <DataTable :value="resumo?.porOperador ?? []" :loading="!resumo && !erro" data-key="usuarioId" size="small">
          <template #empty>Nenhuma saída no período.</template>
          <Column field="nome" header="Quem registrou a saída" />
          <Column field="saidas" header="Saídas" class="coluna-numero" />
          <Column header="Recebido" class="coluna-numero">
            <template #body="{ data }">{{ formatarMoeda((data as ResumoCaixa['porOperador'][number]).total) }}</template>
          </Column>
        </DataTable>
      </section>
    </div>

    <!-- Lançamentos: cada saída do período -->
    <section class="painel-tabela">
      <h2>Saídas do período</h2>

      <div v-if="telaPequena" class="lancamentos">
        <p v-if="!carregando && itens.length === 0" class="texto-suave vazio">Nenhuma saída no período.</p>
        <div v-for="r in itens" :key="r.id" class="lancamento">
          <span class="lancamento-topo">
            <strong class="placa-veiculo">{{ formatarPlaca(r.veiculo.placa) }}</strong>
            <strong>{{ formatarMoeda(r.valorCobrado ?? 0) }}</strong>
          </span>
          <span class="texto-suave">
            Saída {{ formatarDataHora(r.saida!) }} · {{ permanencia(r) }} ·
            <span class="sem-quebra">vaga {{ r.vaga.numero }}</span>
          </span>
        </div>
      </div>

      <DataTable v-else :value="itens" :loading="carregando" data-key="id" striped-rows size="small">
        <template #empty>Nenhuma saída no período.</template>
        <Column header="Saída">
          <template #body="{ data }">{{ formatarDataHora((data as RegistroDetalhado).saida!) }}</template>
        </Column>
        <Column header="Placa">
          <template #body="{ data }">
            <strong class="placa-veiculo">{{ formatarPlaca((data as RegistroDetalhado).veiculo.placa) }}</strong>
          </template>
        </Column>
        <Column field="cliente.nome" header="Cliente" />
        <Column field="vaga.numero" header="Vaga" />
        <Column header="Permanência">
          <template #body="{ data }">{{ permanencia(data as RegistroDetalhado) }}</template>
        </Column>
        <Column header="Operador">
          <template #body="{ data }">{{ operador(data as RegistroDetalhado) }}</template>
        </Column>
        <Column header="Valor" class="coluna-numero">
          <template #body="{ data }">{{ formatarMoeda((data as RegistroDetalhado).valorCobrado ?? 0) }}</template>
        </Column>
      </DataTable>

      <Paginator
        v-if="total > porPagina"
        :first="(pagina - 1) * porPagina"
        :rows="porPagina"
        :total-records="total"
        :template="telaPequena ? 'PrevPageLink CurrentPageReport NextPageLink' : undefined"
        current-page-report-template="{currentPage} de {totalPages}"
        @page="(e) => lancamentos.irParaPagina(e.page + 1)"
      />
    </section>
  </div>
</template>

<style scoped>
.tela {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
.filtros {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
}
.filtro-periodo {
  width: 16rem;
}

/* ---------- Números principais ---------- */
.cartoes-resumo {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
}
.cartao-resumo {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 1rem 1.125rem;
  border-radius: var(--vc-raio);
  background: var(--vc-cartao);
  border: 1px solid var(--vc-borda);
  box-shadow: var(--vc-sombra);
}
.cartao-resumo.destaque {
  border-color: color-mix(in srgb, var(--p-primary-color) 45%, var(--vc-borda));
  background: color-mix(in srgb, var(--p-primary-color) 7%, var(--vc-cartao));
}
.cartao-resumo.destaque .valor-grande {
  color: var(--p-primary-color);
}
.cartao-resumo.aberto {
  border-style: dashed;
}
.rotulo {
  font-size: 0.85rem;
  color: var(--vc-texto-suave);
}
.valor-grande {
  font-size: 1.625rem;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}
.cartao-resumo small {
  font-size: 0.8rem;
}
.aviso {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin: 0;
  font-size: 0.875rem;
}

/* ---------- Tabelas ---------- */
.divisoes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}
.painel-tabela {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem 1.125rem;
  border-radius: var(--vc-raio);
  background: var(--vc-cartao);
  border: 1px solid var(--vc-borda);
  box-shadow: var(--vc-sombra);
}
.painel-tabela h2 {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}
:deep(.coluna-numero) {
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
:deep(th.coluna-numero .p-datatable-column-header-content) {
  justify-content: flex-end;
}
.sem-quebra {
  white-space: nowrap;
}
.lancamentos {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.lancamento {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--vc-borda);
}
.lancamento:last-child {
  border-bottom: none;
}
.lancamento-topo {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.vazio {
  text-align: center;
  padding: 1.5rem 0;
  margin: 0;
}

@media (max-width: 1100px) {
  .cartoes-resumo {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 768px) {
  .filtro-periodo {
    flex: 1;
    width: auto;
  }
  .cartoes-resumo {
    gap: 0.625rem;
  }
  .cartao-resumo {
    padding: 0.75rem;
  }
  .valor-grande {
    font-size: 1.3rem;
  }
  .divisoes {
    grid-template-columns: 1fr;
  }
  .painel-tabela {
    padding: 0.75rem;
  }
}
</style>
