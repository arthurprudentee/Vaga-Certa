<script setup lang="ts">
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Message from 'primevue/message'
import { computed } from 'vue'
import IconeVeiculo from '../../components/IconeVeiculo.vue'
import FiltroPeriodo from '../../components/relatorios/FiltroPeriodo.vue'
import GraficoBarras from '../../components/relatorios/GraficoBarras.vue'
import IndicadorRelatorio from '../../components/relatorios/IndicadorRelatorio.vue'
import SecaoRelatorio from '../../components/relatorios/SecaoRelatorio.vue'
import { useRelatorio } from '../../composables/useRelatorio'
import { relatoriosApi } from '../../services/recursos'
import type { RelatorioFinanceiro } from '../../types'
import { formatarDataHora, formatarMoeda, formatarPlaca } from '../../utils/formatacao'
import {
  diaDaSemana,
  formatarDia,
  formatarPercentual,
  formatarVariacao,
  NOMES_FAIXA,
} from '../../utils/relatorios'
import { NOMES_TIPO } from '../../utils/rotulos'

type Linha<K extends keyof RelatorioFinanceiro> = RelatorioFinanceiro[K] extends (infer T)[] ? T : never

const { inicio, fim, dados, erro, carregando, longoDemais, descricao, sufixoArquivo, carregar } =
  useRelatorio(relatoriosApi.financeiro)

const r = computed(() => dados.value)
const moeda = (v: number | undefined) => (r.value && v !== undefined ? formatarMoeda(v) : null)

const anterior = computed(() => {
  const p = r.value?.periodoAnterior
  if (!p) return ''
  const dia = (iso: string) => new Date(iso).toLocaleDateString('pt-BR')
  const intervalo = dia(p.de) === dia(p.ate) ? dia(p.de) : `${dia(p.de)} a ${dia(p.ate)}`
  return `${intervalo}: ${formatarMoeda(p.receita)} em ${p.saidas} saída(s)`
})
const classeVariacao = computed(() => {
  const v = r.value?.periodoAnterior.variacao
  return v ? (v > 0 ? 'variacao-alta' : 'variacao-baixa') : ''
})

const arquivo = (nome: string) => `financeiro_${nome}_${sufixoArquivo.value}`
const csvPorDia = () => ({
  colunas: ['Dia', 'Saídas', 'Receita (R$)'],
  linhas: (r.value?.porDia ?? []).map((d) => [formatarDia(d.dia, true), d.saidas, d.receita]),
})
const csvPorTipo = () => ({
  colunas: ['Tipo', 'Saídas', 'Receita (R$)', 'Ticket médio (R$)', 'Participação (%)'],
  linhas: (r.value?.porTipo ?? []).map((t) => [
    NOMES_TIPO[t.tipo],
    t.saidas,
    t.receita,
    t.ticketMedio,
    Math.round(t.participacao * 1000) / 10,
  ]),
})
const csvPorFaixa = () => ({
  colunas: ['Permanência', 'Saídas', 'Receita (R$)'],
  linhas: (r.value?.porFaixa ?? []).map((f) => [NOMES_FAIXA[f.faixa], f.saidas, f.receita]),
})
const csvPorOperador = () => ({
  colunas: ['Operador', 'Saídas', 'Receita (R$)'],
  linhas: (r.value?.porOperador ?? []).map((o) => [o.nome, o.saidas, o.receita]),
})
const csvMaiores = () => ({
  colunas: ['Placa', 'Cliente', 'Entrada', 'Saída', 'Valor (R$)'],
  linhas: (r.value?.maioresCobrancas ?? []).map((c) => [
    formatarPlaca(c.placa),
    c.cliente,
    formatarDataHora(c.entrada),
    formatarDataHora(c.saida),
    c.valor,
  ]),
})
</script>

<template>
  <div class="rel-tela">
    <FiltroPeriodo
      v-model:inicio="inicio"
      v-model:fim="fim"
      :longo-demais="longoDemais"
      :carregando="carregando"
      :descricao="descricao"
      @atualizar="carregar"
    />

    <Message v-if="erro" severity="error" :closable="false">Não foi possível carregar o relatório: {{ erro }}</Message>

    <div class="rel-indicadores">
      <IndicadorRelatorio rotulo="Receita das saídas" :valor="moeda(r?.receita)" destaque>
        <template #detalhe>
          <template v-if="r?.periodoAnterior.variacao != null">
            <span :class="classeVariacao">{{ formatarVariacao(r.periodoAnterior.variacao) }}</span>
            em relação ao período anterior
          </template>
          <template v-else>sem receita no período anterior para comparar</template>
        </template>
      </IndicadorRelatorio>
      <IndicadorRelatorio
        rotulo="Saídas"
        :valor="r ? String(r.saidas) : null"
        :detalhe="r?.saidasSemCobranca ? `${r.saidasSemCobranca} sem cobrança (tolerância ou mensalista)` : undefined"
      />
      <IndicadorRelatorio
        rotulo="Mensalidades"
        :valor="moeda(r?.mensalidades.receita)"
        :detalhe="r ? `${r.mensalidades.pagamentos} pagamento(s) no período` : undefined"
      />
      <IndicadorRelatorio rotulo="Ticket médio" :valor="moeda(r?.ticketMedio)" detalhe="por saída cobrada" />
      <IndicadorRelatorio rotulo="Média por dia" :valor="moeda(r?.mediaDiaria)" :detalhe="r ? `${r.porDia.length} dia(s)` : undefined" />
      <IndicadorRelatorio
        rotulo="A receber (estacionados agora)"
        :valor="moeda(r?.aReceber.valorEstimado)"
        :detalhe="r ? `${r.aReceber.veiculos} veículo(s), se saíssem agora` : undefined"
      />
    </div>

    <p v-if="r" class="texto-suave comparacao">
      <i class="pi pi-calendar" aria-hidden="true" /> Período anterior, de mesma duração — {{ anterior }}
    </p>

    <SecaoRelatorio
      titulo="Receita por dia"
      descricao="Valores recebidos nas saídas de cada dia."
      :csv="csvPorDia"
      :arquivo="arquivo('por_dia')"
    >
      <GraficoBarras
        v-if="r"
        :categorias="r.porDia.map((d) => formatarDia(d.dia))"
        :detalhes="r.porDia.map((d) => `${diaDaSemana(d.dia)}, ${formatarDia(d.dia, true)} · ${d.saidas} saída(s)`)"
        :series="[{ nome: 'Receita', valores: r.porDia.map((d) => d.receita) }]"
        :formatar="formatarMoeda"
        rotulo-categoria="Dia"
      />
    </SecaoRelatorio>

    <div class="rel-grade-2">
      <SecaoRelatorio titulo="Por tipo de veículo" :csv="csvPorTipo" :arquivo="arquivo('por_tipo')">
        <DataTable :value="r?.porTipo ?? []" :loading="!r && !erro" data-key="tipo" size="small">
          <Column header="Tipo">
            <template #body="{ data }">
              <span class="sem-quebra"><IconeVeiculo :tipo="(data as Linha<'porTipo'>).tipo" class="icone-tipo" />{{ NOMES_TIPO[(data as Linha<'porTipo'>).tipo] }}</span>
            </template>
          </Column>
          <Column field="saidas" header="Saídas" class="coluna-numero" />
          <Column header="Receita" class="coluna-numero">
            <template #body="{ data }">{{ formatarMoeda((data as Linha<'porTipo'>).receita) }}</template>
          </Column>
          <Column header="Ticket médio" class="coluna-numero">
            <template #body="{ data }">{{ formatarMoeda((data as Linha<'porTipo'>).ticketMedio) }}</template>
          </Column>
          <Column header="Participação" class="coluna-numero">
            <template #body="{ data }">{{ formatarPercentual((data as Linha<'porTipo'>).participacao) }}</template>
          </Column>
        </DataTable>
      </SecaoRelatorio>

      <SecaoRelatorio titulo="Por tempo de permanência" :csv="csvPorFaixa" :arquivo="arquivo('por_permanencia')">
        <DataTable :value="r?.porFaixa ?? []" :loading="!r && !erro" data-key="faixa" size="small">
          <Column header="Permanência">
            <template #body="{ data }">{{ NOMES_FAIXA[(data as Linha<'porFaixa'>).faixa] }}</template>
          </Column>
          <Column field="saidas" header="Saídas" class="coluna-numero" />
          <Column header="Receita" class="coluna-numero">
            <template #body="{ data }">{{ formatarMoeda((data as Linha<'porFaixa'>).receita) }}</template>
          </Column>
        </DataTable>
      </SecaoRelatorio>
    </div>

    <div class="rel-grade-2">
      <SecaoRelatorio titulo="Por operador" descricao="Quem registrou as saídas." :csv="csvPorOperador" :arquivo="arquivo('por_operador')">
        <DataTable :value="r?.porOperador ?? []" :loading="!r && !erro" data-key="usuarioId" size="small">
          <template #empty>Nenhuma saída no período.</template>
          <Column field="nome" header="Operador" />
          <Column field="saidas" header="Saídas" class="coluna-numero" />
          <Column header="Receita" class="coluna-numero">
            <template #body="{ data }">{{ formatarMoeda((data as Linha<'porOperador'>).receita) }}</template>
          </Column>
        </DataTable>
      </SecaoRelatorio>

      <SecaoRelatorio titulo="Maiores cobranças" descricao="As 10 saídas de maior valor." :csv="csvMaiores" :arquivo="arquivo('maiores_cobrancas')">
        <DataTable :value="r?.maioresCobrancas ?? []" :loading="!r && !erro" data-key="registroId" size="small">
          <template #empty>Nenhuma cobrança no período.</template>
          <Column header="Placa">
            <template #body="{ data }">
              <strong class="placa-veiculo">{{ formatarPlaca((data as Linha<'maioresCobrancas'>).placa) }}</strong>
            </template>
          </Column>
          <Column field="cliente" header="Cliente" />
          <Column header="Saída">
            <template #body="{ data }">{{ formatarDataHora((data as Linha<'maioresCobrancas'>).saida) }}</template>
          </Column>
          <Column header="Valor" class="coluna-numero">
            <template #body="{ data }">{{ formatarMoeda((data as Linha<'maioresCobrancas'>).valor) }}</template>
          </Column>
        </DataTable>
      </SecaoRelatorio>
    </div>
  </div>
</template>

<style scoped>
.comparacao {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin: 0;
  font-size: 0.875rem;
}
</style>
