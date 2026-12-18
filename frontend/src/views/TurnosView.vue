<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import Paginator from 'primevue/paginator'
import SelectButton from 'primevue/selectbutton'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import { useToast } from 'primevue/usetoast'
import { computed, ref, watch } from 'vue'
import DialogoFechamento from '../components/caixa/DialogoFechamento.vue'
import { useListaPaginada } from '../composables/useListaPaginada'
import { useMeuCaixa } from '../composables/useMeuCaixa'
import { useAtualizacaoPeriodica, useTelaPequena } from '../composables/uteis'
import { mensagemDeErro } from '../services/api'
import { caixasApi } from '../services/recursos'
import { useAuthStore } from '../stores/auth'
import type { TurnoCaixa } from '../types'
import { COR_DIFERENCA, situacaoDaDiferenca } from '../utils/caixa'
import { formatarDataHora, formatarMoeda } from '../utils/formatacao'
import { ICONES_FORMA, NOMES_FORMA } from '../utils/rotulos'

const auth = useAuthStore()
const toast = useToast()
const telaPequena = useTelaPequena()
const meuCaixa = useMeuCaixa()

const erroCaixa = ref('')
const fundoTroco = ref<number | null>(0)
const abrindo = ref(false)
/** Caixa sendo fechado no diálogo (o próprio ou, para o admin, o de outro operador). */
const fechando = ref<TurnoCaixa | null>(null)
/** Caixa com os detalhes abertos. */
const detalhe = ref<TurnoCaixa | null>(null)

async function carregarMeuCaixa() {
  try {
    await meuCaixa.carregar()
    erroCaixa.value = ''
  } catch (e) {
    erroCaixa.value = mensagemDeErro(e)
  }
}
// Os totais mudam a cada saída registrada (inclusive em outras abas).
useAtualizacaoPeriodica(carregarMeuCaixa, 30_000)

async function abrir() {
  abrindo.value = true
  try {
    await meuCaixa.abrir(fundoTroco.value ?? 0)
    toast.add({ severity: 'success', summary: 'Caixa aberto', detail: `Fundo de troco: ${formatarMoeda(fundoTroco.value ?? 0)}`, life: 4000 })
    erroCaixa.value = ''
    void turnos.carregar()
  } catch (e) {
    erroCaixa.value = mensagemDeErro(e)
  } finally {
    abrindo.value = false
  }
}

// ---------- Lista de turnos ----------

type Situacao = 'todos' | 'aberto' | 'fechado'
const situacao = ref<Situacao>('todos')
const opcoesSituacao = [
  { rotulo: 'Todos', valor: 'todos' },
  { rotulo: 'Abertos', valor: 'aberto' },
  { rotulo: 'Fechados', valor: 'fechado' },
]

const turnos = useListaPaginada((p) =>
  caixasApi.listar({
    pagina: p.pagina,
    porPagina: p.porPagina,
    ...(situacao.value !== 'todos' && { situacao: situacao.value }),
  }),
)
const { itens, total, pagina, porPagina, carregando, erro: erroLista } = turnos
watch(situacao, () => turnos.irParaPagina(1))

function aoFechar(fechado: TurnoCaixa) {
  detalhe.value = fechado
  void turnos.carregar()
}


function dinheiroDe(t: TurnoCaixa): number {
  return t.totais.porForma.find((f) => f.forma === 'dinheiro')?.total ?? 0
}
function rotuloDiferenca(d: number): string {
  const s = situacaoDaDiferenca(d)
  if (s === 'confere') return 'Confere'
  return `${s === 'sobra' ? 'Sobra' : 'Falta'} ${formatarMoeda(Math.abs(d))}`
}
/** Admin pode fechar o caixa de qualquer operador; o porteiro, só o próprio (pelo cartão acima). */
function podeFechar(t: TurnoCaixa): boolean {
  return !t.fechadoEm && (auth.ehAdmin || t.operador.id === auth.usuario?.id)
}

const caixa = computed(() => meuCaixa.caixa.value)
</script>

<template>
  <div class="tela">
    <!-- Meu caixa -->
    <section class="painel">
      <div class="cabecalho">
        <h2>Meu caixa</h2>
        <Tag v-if="caixa" value="Aberto" severity="success" icon="pi pi-lock-open" />
        <Tag v-else-if="meuCaixa.carregado.value" value="Fechado" severity="secondary" icon="pi pi-lock" />
      </div>

      <Message v-if="erroCaixa" severity="error" :closable="false">{{ erroCaixa }}</Message>

      <Skeleton v-if="!meuCaixa.carregado.value && !erroCaixa" height="6rem" />

      <!-- Caixa aberto: totais do turno -->
      <template v-else-if="caixa">
        <p class="texto-suave subtitulo">
          Aberto em {{ formatarDataHora(caixa.abertoEm) }} · fundo de troco {{ formatarMoeda(caixa.fundoTroco) }} ·
          {{ caixa.totais.saidas }} saída(s)<template v-if="caixa.totais.saidasSemCobranca">, {{ caixa.totais.saidasSemCobranca }} sem cobrança</template><template v-if="caixa.totais.mensalidades.saidas"> · {{ caixa.totais.mensalidades.saidas }} mensalidade(s) ({{ formatarMoeda(caixa.totais.mensalidades.total) }})</template>
        </p>

        <div class="formas">
          <div v-for="f in caixa.totais.porForma" :key="f.forma" class="forma">
            <span class="rotulo"><i :class="ICONES_FORMA[f.forma]" aria-hidden="true" /> {{ NOMES_FORMA[f.forma] }}</span>
            <strong class="valor">{{ formatarMoeda(f.total) }}</strong>
            <small class="texto-suave">{{ f.saidas }} lançamento(s)</small>
          </div>
        </div>

        <div class="rodape-caixa">
          <div class="totais">
            <div>
              <span class="rotulo">Total recebido</span>
              <strong class="valor destaque">{{ formatarMoeda(caixa.totais.recebido) }}</strong>
            </div>
            <div>
              <span class="rotulo">Dinheiro esperado na gaveta</span>
              <strong class="valor">{{ formatarMoeda(caixa.totais.dinheiroEsperado) }}</strong>
            </div>
          </div>
          <Button label="Fechar caixa" icon="pi pi-lock" severity="danger" @click="fechando = caixa" />
        </div>
      </template>

      <!-- Caixa fechado: abrir -->
      <template v-else-if="meuCaixa.carregado.value">
        <p class="texto-suave subtitulo">
          Abra o caixa no início do turno. Saídas cobradas só podem ser registradas com o caixa aberto.
        </p>
        <div class="abrir">
          <div class="campo">
            <label for="turno-fundo">Fundo de troco</label>
            <InputNumber v-model="fundoTroco" input-id="turno-fundo" mode="currency" currency="BRL" locale="pt-BR" :min="0" :max="100000" />
          </div>
          <Button label="Abrir caixa" icon="pi pi-lock-open" :loading="abrindo" @click="abrir" />
        </div>
      </template>
    </section>

    <!-- Turnos anteriores -->
    <section class="painel">
      <div class="cabecalho">
        <h2>{{ auth.ehAdmin ? 'Turnos de todos os operadores' : 'Meus turnos' }}</h2>
        <SelectButton
          v-model="situacao"
          :options="opcoesSituacao"
          option-label="rotulo"
          option-value="valor"
          :allow-empty="false"
          aria-label="Situação do caixa"
        />
      </div>

      <Message v-if="erroLista" severity="error" :closable="false">{{ erroLista }}</Message>

      <div v-if="telaPequena" class="lista">
        <p v-if="!carregando && itens.length === 0" class="texto-suave vazio">Nenhum turno encontrado.</p>
        <button v-for="t in itens" :key="t.id" type="button" class="item" @click="detalhe = t">
          <span class="item-topo">
            <strong>{{ auth.ehAdmin ? t.operador.nome : formatarDataHora(t.abertoEm) }}</strong>
            <strong>{{ formatarMoeda(t.totais.recebido) }}</strong>
          </span>
          <span class="item-base">
            <span class="texto-suave">{{ auth.ehAdmin ? formatarDataHora(t.abertoEm) : `${t.totais.saidas} saída(s)` }}</span>
            <Tag v-if="!t.fechadoEm" value="Aberto" severity="success" />
            <Tag
              v-else-if="t.totais.diferenca !== undefined"
              :value="rotuloDiferenca(t.totais.diferenca)"
              :severity="COR_DIFERENCA[situacaoDaDiferenca(t.totais.diferenca)]"
            />
          </span>
        </button>
      </div>

      <DataTable v-else :value="itens" :loading="carregando" data-key="id" striped-rows size="small">
        <template #empty>Nenhum turno encontrado.</template>
        <Column v-if="auth.ehAdmin" field="operador.nome" header="Operador" />
        <Column header="Abertura">
          <template #body="{ data }">{{ formatarDataHora((data as TurnoCaixa).abertoEm) }}</template>
        </Column>
        <Column header="Fechamento">
          <template #body="{ data }">
            <template v-if="(data as TurnoCaixa).fechadoEm">{{ formatarDataHora((data as TurnoCaixa).fechadoEm!) }}</template>
            <Tag v-else value="Aberto" severity="success" />
          </template>
        </Column>
        <Column field="totais.saidas" header="Saídas" class="coluna-numero" />
        <Column header="Recebido" class="coluna-numero">
          <template #body="{ data }">{{ formatarMoeda((data as TurnoCaixa).totais.recebido) }}</template>
        </Column>
        <Column header="Esperado em dinheiro" class="coluna-numero">
          <template #body="{ data }">{{ formatarMoeda((data as TurnoCaixa).totais.dinheiroEsperado) }}</template>
        </Column>
        <Column header="Contado" class="coluna-numero">
          <template #body="{ data }">
            {{ (data as TurnoCaixa).dinheiroContado !== undefined ? formatarMoeda((data as TurnoCaixa).dinheiroContado!) : '—' }}
          </template>
        </Column>
        <Column header="Conferência">
          <template #body="{ data }">
            <Tag
              v-if="(data as TurnoCaixa).totais.diferenca !== undefined"
              :value="rotuloDiferenca((data as TurnoCaixa).totais.diferenca!)"
              :severity="COR_DIFERENCA[situacaoDaDiferenca((data as TurnoCaixa).totais.diferenca!)]"
            />
            <span v-else class="texto-suave">—</span>
          </template>
        </Column>
        <Column style="width: 1%">
          <template #body="{ data }">
            <div class="acoes">
              <Button icon="pi pi-eye" text rounded severity="secondary" aria-label="Detalhes" title="Detalhes" @click="detalhe = data as TurnoCaixa" />
              <Button
                v-if="podeFechar(data as TurnoCaixa)"
                icon="pi pi-lock"
                text
                rounded
                severity="danger"
                aria-label="Fechar caixa"
                title="Fechar caixa"
                @click="fechando = data as TurnoCaixa"
              />
            </div>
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
        @page="(e) => turnos.irParaPagina(e.page + 1)"
      />
    </section>

    <DialogoFechamento v-model:caixa="fechando" @fechado="aoFechar" />

    <!-- Detalhes de um turno -->
    <Dialog
      :visible="detalhe !== null"
      modal
      header="Turno de caixa"
      :style="{ width: '28rem' }"
      :breakpoints="{ '575px': '95vw' }"
      :draggable="false"
      @update:visible="(v) => !v && (detalhe = null)"
    >
      <div v-if="detalhe" class="detalhe">
        <dl class="dados">
          <dt>Operador</dt>
          <dd>{{ detalhe.operador.nome }}</dd>
          <dt>Abertura</dt>
          <dd>{{ formatarDataHora(detalhe.abertoEm) }}</dd>
          <dt>Fechamento</dt>
          <dd>
            <template v-if="detalhe.fechadoEm">
              {{ formatarDataHora(detalhe.fechadoEm) }}
              <small v-if="detalhe.fechadoPor && detalhe.fechadoPor.id !== detalhe.operador.id" class="texto-suave">
                por {{ detalhe.fechadoPor.nome }}
              </small>
            </template>
            <Tag v-else value="Aberto" severity="success" />
          </dd>
        </dl>

        <dl class="dados valores">
          <template v-for="f in detalhe.totais.porForma" :key="f.forma">
            <dt>{{ NOMES_FORMA[f.forma] }} <small class="texto-suave">({{ f.saidas }})</small></dt>
            <dd>{{ formatarMoeda(f.total) }}</dd>
          </template>
          <dt class="total">Total recebido</dt>
          <dd class="total">{{ formatarMoeda(detalhe.totais.recebido) }}</dd>
          <template v-if="detalhe.totais.mensalidades.saidas">
            <dt class="texto-suave">Inclui {{ detalhe.totais.mensalidades.saidas }} mensalidade(s)</dt>
            <dd class="texto-suave">{{ formatarMoeda(detalhe.totais.mensalidades.total) }}</dd>
          </template>
        </dl>

        <dl class="dados valores">
          <dt>Fundo de troco</dt>
          <dd>{{ formatarMoeda(detalhe.fundoTroco) }}</dd>
          <dt>+ Recebido em dinheiro</dt>
          <dd>{{ formatarMoeda(dinheiroDe(detalhe)) }}</dd>
          <dt class="total">Esperado na gaveta</dt>
          <dd class="total">{{ formatarMoeda(detalhe.totais.dinheiroEsperado) }}</dd>
          <template v-if="detalhe.dinheiroContado !== undefined">
            <dt>Contado</dt>
            <dd>{{ formatarMoeda(detalhe.dinheiroContado) }}</dd>
          </template>
        </dl>

        <Tag
          v-if="detalhe.totais.diferenca !== undefined"
          class="resultado"
          :value="rotuloDiferenca(detalhe.totais.diferenca)"
          :severity="COR_DIFERENCA[situacaoDaDiferenca(detalhe.totais.diferenca)]"
        />
        <p v-if="detalhe.observacoes" class="observacoes">{{ detalhe.observacoes }}</p>
      </div>
    </Dialog>
  </div>
</template>

<style scoped>
.tela {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
.painel {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
  padding: 1rem 1.125rem;
  border-radius: var(--vc-raio);
  background: var(--vc-cartao);
  border: 1px solid var(--vc-borda);
  box-shadow: var(--vc-sombra);
}
.cabecalho {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
}
.cabecalho h2 {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}
.subtitulo {
  margin: 0;
  font-size: 0.875rem;
}
.formas {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
}
.forma {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  padding: 0.75rem 0.875rem;
  border-radius: var(--vc-raio-sm);
  background: var(--vc-hover);
}
.rotulo {
  font-size: 0.85rem;
  color: var(--vc-texto-suave);
}
.valor {
  font-size: 1.25rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.valor.destaque {
  color: var(--p-primary-color);
  font-size: 1.5rem;
}
.rodape-caixa {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1rem;
}
.totais {
  display: flex;
  flex-wrap: wrap;
  gap: 2rem;
}
.totais > div {
  display: flex;
  flex-direction: column;
}
.abrir {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.75rem;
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
:deep(.coluna-numero) {
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
:deep(th.coluna-numero .p-datatable-column-header-content) {
  justify-content: flex-end;
}
.acoes {
  display: flex;
  gap: 0.25rem;
}
.lista {
  display: flex;
  flex-direction: column;
}
.item {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  padding: 0.75rem 0;
  border: none;
  border-bottom: 1px solid var(--vc-borda);
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.item:last-child {
  border-bottom: none;
}
.item-topo,
.item-base {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.vazio {
  text-align: center;
  padding: 1.5rem 0;
  margin: 0;
}
.detalhe {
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
.dados.valores {
  grid-template-columns: 1fr auto;
}
.dados.valores dd {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.dados .total {
  padding-top: 0.375rem;
  border-top: 1px solid var(--vc-borda);
  font-weight: 600;
  color: inherit;
}
.resultado {
  align-self: center;
  font-size: 1rem;
}
.observacoes {
  margin: 0;
  padding: 0.75rem;
  border-radius: var(--vc-raio-sm);
  background: var(--vc-hover);
  white-space: pre-wrap;
}

@media (max-width: 768px) {
  .formas {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .painel {
    padding: 0.75rem;
  }
}
</style>
