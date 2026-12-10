<script setup lang="ts">
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Message from 'primevue/message'
import { computed } from 'vue'
import IconeVeiculo from '../../components/IconeVeiculo.vue'
import FiltroPeriodo from '../../components/relatorios/FiltroPeriodo.vue'
import IndicadorRelatorio from '../../components/relatorios/IndicadorRelatorio.vue'
import SecaoRelatorio from '../../components/relatorios/SecaoRelatorio.vue'
import { useRelatorio } from '../../composables/useRelatorio'
import { relatoriosApi } from '../../services/recursos'
import type { RelatorioInformativo } from '../../types'
import { formatarDataHora, formatarMoeda } from '../../utils/formatacao'
import { formatarPercentual } from '../../utils/relatorios'
import { NOMES_TIPO } from '../../utils/rotulos'

type Frequente = RelatorioInformativo['clientesFrequentes'][number]
type VeiculosTipo = RelatorioInformativo['veiculos']['porTipo'][number]
type VagasTipo = RelatorioInformativo['vagas']['porTipo'][number]

const { inicio, fim, dados, erro, carregando, longoDemais, descricao, sufixoArquivo, carregar } =
  useRelatorio(relatoriosApi.informativo)

const r = computed(() => dados.value)

const parteDosClientes = computed(() =>
  r.value?.clientes.total ? formatarPercentual(r.value.clientes.comMovimento / r.value.clientes.total) : '0%',
)
const parteDosVeiculos = (total: number) =>
  r.value?.veiculos.total ? formatarPercentual(total / r.value.veiculos.total) : '—'

const arquivo = (nome: string) => `informativo_${nome}_${sufixoArquivo.value}`
const csvFrequentes = () => ({
  colunas: ['Cliente', 'Visitas', 'Total pago (R$)', 'Última visita'],
  linhas: (r.value?.clientesFrequentes ?? []).map((c) => [
    c.nome,
    c.visitas,
    c.totalPago,
    formatarDataHora(c.ultimaVisita),
  ]),
})
const csvVeiculos = () => ({
  colunas: ['Tipo', 'Veículos'],
  linhas: (r.value?.veiculos.porTipo ?? []).map((v) => [NOMES_TIPO[v.tipo], v.total]),
})
const csvVagas = () => ({
  colunas: ['Tipo', 'Total', 'Livres', 'Ocupadas', 'Em manutenção'],
  linhas: (r.value?.vagas.porTipo ?? []).map((v) => [
    NOMES_TIPO[v.tipo],
    v.total,
    v.livre,
    v.ocupada,
    v.manutencao,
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
      <IndicadorRelatorio
        rotulo="Clientes cadastrados"
        :valor="r ? String(r.clientes.total) : null"
        :detalhe="r ? `${r.clientes.novos} novo(s) no período` : undefined"
        destaque
      />
      <IndicadorRelatorio
        rotulo="Clientes que estacionaram"
        :valor="r ? String(r.clientes.comMovimento) : null"
        :detalhe="`${parteDosClientes} da base no período`"
      />
      <IndicadorRelatorio
        rotulo="Veículos cadastrados"
        :valor="r ? String(r.veiculos.total) : null"
        :detalhe="r ? `${r.veiculos.novos} novo(s) no período` : undefined"
      />
      <IndicadorRelatorio
        rotulo="Vagas"
        :valor="r ? String(r.vagas.total) : null"
        detalhe="situação agora"
      />
      <IndicadorRelatorio
        rotulo="Usuários ativos"
        :valor="r ? String(r.usuarios.ativos) : null"
        :detalhe="r ? `${r.usuarios.administradores} administrador(es), ${r.usuarios.porteiros} porteiro(s)${r.usuarios.inativos ? ` · ${r.usuarios.inativos} desativado(s)` : ''}` : undefined"
      />
    </div>

    <SecaoRelatorio
      titulo="Clientes mais frequentes"
      descricao="Os 10 clientes com mais entradas no período (entradas canceladas não contam)."
      :csv="csvFrequentes"
      :arquivo="arquivo('clientes_frequentes')"
    >
      <DataTable :value="r?.clientesFrequentes ?? []" :loading="!r && !erro" data-key="clienteId" size="small">
        <template #empty>Nenhum cliente estacionou no período.</template>
        <Column header="Cliente">
          <template #body="{ data }">
            <RouterLink :to="{ name: 'cliente-detalhe', params: { id: (data as Frequente).clienteId } }">
              {{ (data as Frequente).nome }}
            </RouterLink>
          </template>
        </Column>
        <Column field="visitas" header="Visitas" class="coluna-numero" />
        <Column header="Total pago" class="coluna-numero">
          <template #body="{ data }">{{ formatarMoeda((data as Frequente).totalPago) }}</template>
        </Column>
        <Column header="Última visita" class="coluna-numero">
          <template #body="{ data }">{{ formatarDataHora((data as Frequente).ultimaVisita) }}</template>
        </Column>
      </DataTable>
    </SecaoRelatorio>

    <div class="rel-grade-2">
      <SecaoRelatorio titulo="Veículos por tipo" descricao="Todos os veículos cadastrados." :csv="csvVeiculos" :arquivo="arquivo('veiculos')">
        <DataTable :value="r?.veiculos.porTipo ?? []" :loading="!r && !erro" data-key="tipo" size="small">
          <Column header="Tipo">
            <template #body="{ data }">
              <span class="sem-quebra"><IconeVeiculo :tipo="(data as VeiculosTipo).tipo" class="icone-tipo" />{{ NOMES_TIPO[(data as VeiculosTipo).tipo] }}</span>
            </template>
          </Column>
          <Column field="total" header="Veículos" class="coluna-numero" />
          <Column header="% da frota" class="coluna-numero">
            <template #body="{ data }">{{ parteDosVeiculos((data as VeiculosTipo).total) }}</template>
          </Column>
        </DataTable>
      </SecaoRelatorio>

      <SecaoRelatorio titulo="Vagas por tipo" descricao="Situação neste momento." :csv="csvVagas" :arquivo="arquivo('vagas')">
        <DataTable :value="r?.vagas.porTipo ?? []" :loading="!r && !erro" data-key="tipo" size="small">
          <Column header="Tipo">
            <template #body="{ data }">
              <span class="sem-quebra"><IconeVeiculo :tipo="(data as VagasTipo).tipo" class="icone-tipo" />{{ NOMES_TIPO[(data as VagasTipo).tipo] }}</span>
            </template>
          </Column>
          <Column field="total" header="Total" class="coluna-numero" />
          <Column field="livre" header="Livres" class="coluna-numero" />
          <Column field="ocupada" header="Ocupadas" class="coluna-numero" />
          <Column field="manutencao" header="Manutenção" class="coluna-numero" />
        </DataTable>
      </SecaoRelatorio>
    </div>
  </div>
</template>
