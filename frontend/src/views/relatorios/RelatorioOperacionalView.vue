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
import type { RelatorioOperacional } from '../../types'
import { formatarDataHora, formatarDuracao } from '../../utils/formatacao'
import {
  diaDaSemana,
  formatarDia,
  formatarHora,
  formatarPercentual,
  NOMES_FAIXA,
} from '../../utils/relatorios'
import { NOMES_TIPO } from '../../utils/rotulos'

type Linha<K extends keyof RelatorioOperacional> = RelatorioOperacional[K] extends (infer T)[] ? T : never

const { inicio, fim, dados, erro, carregando, longoDemais, descricao, sufixoArquivo, carregar } =
  useRelatorio(relatoriosApi.operacional)

const r = computed(() => dados.value)
const texto = (v: string | number | undefined) => (r.value && v !== undefined ? String(v) : null)

const parteDasSaidas = (saidas: number) => (r.value?.saidas ? formatarPercentual(saidas / r.value.saidas) : '—')

const arquivo = (nome: string) => `operacional_${nome}_${sufixoArquivo.value}`
const csvPorDia = () => ({
  colunas: ['Dia', 'Entradas', 'Saídas'],
  linhas: (r.value?.porDia ?? []).map((d) => [formatarDia(d.dia, true), d.entradas, d.saidas]),
})
const csvPorHora = () => ({
  colunas: ['Hora', 'Entradas', 'Saídas'],
  linhas: (r.value?.porHora ?? []).map((h) => [formatarHora(h.hora), h.entradas, h.saidas]),
})
const csvPorTipo = () => ({
  colunas: ['Tipo', 'Entradas', 'Saídas', 'Permanência média (min)', 'Ocupação média (%)'],
  linhas: (r.value?.porTipo ?? []).map((t) => [
    NOMES_TIPO[t.tipo],
    t.entradas,
    t.saidas,
    t.permanenciaMediaMinutos,
    Math.round(t.ocupacaoMedia * 1000) / 10,
  ]),
})
const csvPorFaixa = () => ({
  colunas: ['Permanência', 'Saídas'],
  linhas: (r.value?.porFaixa ?? []).map((f) => [NOMES_FAIXA[f.faixa], f.saidas]),
})
const csvOperadores = () => ({
  colunas: ['Operador', 'Entradas', 'Saídas', 'Cancelamentos'],
  linhas: (r.value?.operadores ?? []).map((o) => [o.nome, o.entradas, o.saidas, o.cancelamentos]),
})
const csvVagas = () => ({
  colunas: ['Vaga', 'Tipo', 'Usos', 'Tempo ocupada (min)', 'Ocupação (%)'],
  linhas: (r.value?.vagas ?? []).map((v) => [
    v.numero,
    NOMES_TIPO[v.tipo],
    v.usos,
    v.minutosOcupada,
    Math.round(v.ocupacao * 1000) / 10,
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
      <IndicadorRelatorio rotulo="Entradas" :valor="texto(r?.entradas)" destaque />
      <IndicadorRelatorio
        rotulo="Saídas"
        :valor="texto(r?.saidas)"
        :detalhe="r?.cancelamentos ? `${r.cancelamentos} entrada(s) cancelada(s)` : undefined"
      />
      <IndicadorRelatorio
        rotulo="Permanência média"
        :valor="r ? formatarDuracao(r.permanenciaMediaMinutos) : null"
        detalhe="das saídas do período"
      />
      <IndicadorRelatorio
        rotulo="Ocupação média"
        :valor="r ? formatarPercentual(r.ocupacaoMedia) : null"
        detalhe="do tempo das vagas"
      />
      <IndicadorRelatorio
        rotulo="Pico de ocupação"
        :valor="r ? `${r.pico.veiculos} veículo(s)` : null"
        :detalhe="r?.pico.em ? `em ${formatarDataHora(r.pico.em)}` : 'sem veículos no período'"
      />
    </div>

    <SecaoRelatorio titulo="Movimento por dia" :csv="csvPorDia" :arquivo="arquivo('por_dia')">
      <GraficoBarras
        v-if="r"
        :categorias="r.porDia.map((d) => formatarDia(d.dia))"
        :detalhes="r.porDia.map((d) => `${diaDaSemana(d.dia)}, ${formatarDia(d.dia, true)}`)"
        :series="[
          { nome: 'Entradas', valores: r.porDia.map((d) => d.entradas) },
          { nome: 'Saídas', valores: r.porDia.map((d) => d.saidas) },
        ]"
        rotulo-categoria="Dia"
        inteiros
      />
    </SecaoRelatorio>

    <SecaoRelatorio
      titulo="Movimento por hora do dia"
      descricao="Soma de todos os dias do período: mostra os horários de maior movimento."
      :csv="csvPorHora"
      :arquivo="arquivo('por_hora')"
    >
      <GraficoBarras
        v-if="r"
        :categorias="r.porHora.map((h) => formatarHora(h.hora))"
        :detalhes="r.porHora.map((h) => `Das ${formatarHora(h.hora)} às ${formatarHora((h.hora + 1) % 24)}`)"
        :series="[
          { nome: 'Entradas', valores: r.porHora.map((h) => h.entradas) },
          { nome: 'Saídas', valores: r.porHora.map((h) => h.saidas) },
        ]"
        rotulo-categoria="Hora"
        inteiros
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
          <Column field="entradas" header="Entradas" class="coluna-numero" />
          <Column field="saidas" header="Saídas" class="coluna-numero" />
          <Column header="Permanência média" class="coluna-numero">
            <template #body="{ data }">{{ formatarDuracao((data as Linha<'porTipo'>).permanenciaMediaMinutos) }}</template>
          </Column>
          <Column header="Ocupação" class="coluna-numero">
            <template #body="{ data }">{{ formatarPercentual((data as Linha<'porTipo'>).ocupacaoMedia) }}</template>
          </Column>
        </DataTable>
      </SecaoRelatorio>

      <SecaoRelatorio titulo="Por tempo de permanência" :csv="csvPorFaixa" :arquivo="arquivo('por_permanencia')">
        <DataTable :value="r?.porFaixa ?? []" :loading="!r && !erro" data-key="faixa" size="small">
          <Column header="Permanência">
            <template #body="{ data }">{{ NOMES_FAIXA[(data as Linha<'porFaixa'>).faixa] }}</template>
          </Column>
          <Column field="saidas" header="Saídas" class="coluna-numero" />
          <Column header="% das saídas" class="coluna-numero">
            <template #body="{ data }">{{ parteDasSaidas((data as Linha<'porFaixa'>).saidas) }}</template>
          </Column>
        </DataTable>
      </SecaoRelatorio>
    </div>

    <SecaoRelatorio
      titulo="Por operador"
      descricao="Entradas, saídas e cancelamentos registrados por cada usuário."
      :csv="csvOperadores"
      :arquivo="arquivo('por_operador')"
    >
      <DataTable :value="r?.operadores ?? []" :loading="!r && !erro" data-key="usuarioId" size="small">
        <template #empty>Nenhum movimento no período.</template>
        <Column field="nome" header="Operador" />
        <Column field="entradas" header="Entradas" class="coluna-numero" />
        <Column field="saidas" header="Saídas" class="coluna-numero" />
        <Column field="cancelamentos" header="Cancelamentos" class="coluna-numero" />
      </DataTable>
    </SecaoRelatorio>

    <SecaoRelatorio
      titulo="Uso das vagas"
      descricao="Clique no cabeçalho para ordenar. Ocupação = tempo ocupada ÷ tempo do período (até agora)."
      :csv="csvVagas"
      :arquivo="arquivo('vagas')"
    >
      <DataTable
        :value="r?.vagas ?? []"
        :loading="!r && !erro"
        data-key="vagaId"
        size="small"
        striped-rows
        scrollable
        scroll-height="28rem"
      >
        <template #empty>Nenhuma vaga cadastrada.</template>
        <Column field="numero" header="Vaga" sortable />
        <Column field="tipo" header="Tipo" sortable>
          <template #body="{ data }">
            <span class="sem-quebra"><IconeVeiculo :tipo="(data as Linha<'vagas'>).tipo" class="icone-tipo" />{{ NOMES_TIPO[(data as Linha<'vagas'>).tipo] }}</span>
          </template>
        </Column>
        <Column field="usos" header="Usos" class="coluna-numero" sortable />
        <Column field="minutosOcupada" header="Tempo ocupada" class="coluna-numero" sortable>
          <template #body="{ data }">{{ formatarDuracao((data as Linha<'vagas'>).minutosOcupada) }}</template>
        </Column>
        <Column field="ocupacao" header="Ocupação" class="coluna-numero" sortable>
          <template #body="{ data }">{{ formatarPercentual((data as Linha<'vagas'>).ocupacao) }}</template>
        </Column>
      </DataTable>
    </SecaoRelatorio>
  </div>
</template>
