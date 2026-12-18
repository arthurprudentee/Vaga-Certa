<script setup lang="ts">
import Button from 'primevue/button'
import Message from 'primevue/message'
import SelectButton from 'primevue/selectbutton'
import Skeleton from 'primevue/skeleton'
import { useToast } from 'primevue/usetoast'
import { computed, ref, watch } from 'vue'
import DialogoEntrada from '../components/operacao/DialogoEntrada.vue'
import DialogoSaida from '../components/operacao/DialogoSaida.vue'
import EditorMapa from '../components/operacao/EditorMapa.vue'
import MapaVagas from '../components/operacao/MapaVagas.vue'
import { usePrecos } from '../composables/usePrecos'
import { useAgora, useAtualizacaoPeriodica } from '../composables/uteis'
import { mensagemDeErro } from '../services/api'
import { mapaApi, registrosApi, vagasApi } from '../services/recursos'
import { useAuthStore } from '../stores/auth'
import type { MapaEstacionamento, RegistroDetalhado, TipoVeiculo, Vaga } from '../types'
import { formatarCronometro, formatarMoeda, formatarPlaca } from '../utils/formatacao'
import { mapaConfigurado } from '../utils/mapa-estacionamento'
import { contarStatus, filtrarPorTipo, montarMapa, type VagaNoMapa } from '../utils/mapa-vagas'
import { NOMES_STATUS_VAGA, NOMES_TIPO, TIPOS_VEICULO } from '../utils/rotulos'
import IconeVeiculo from '../components/IconeVeiculo.vue'

const toast = useToast()
// Cronômetro das vagas ocupadas: atualiza a cada segundo.
const agora = useAgora(1000)
const { carregarPrecos, valorDe } = usePrecos()

const mapa = ref<VagaNoMapa[]>([])
const carregado = ref(false)
const erro = ref('')
const tipo = ref<TipoVeiculo | null>(null)

const entradaAberta = ref(false)
const vagaParaEntrada = ref<Vaga | null>(null)
const registroParaSaida = ref<RegistroDetalhado | null>(null)

const opcoesTipo = [
  { label: 'Todas', value: null },
  ...TIPOS_VEICULO.map((t) => ({ label: NOMES_TIPO[t], value: t })),
]

// ---------- Visão: grade (cartões) ou mapa (planta montada pelo administrador) ----------
const CHAVE_VISAO = 'vagacerta.painel.visao'
const planta = ref<MapaEstacionamento | null>(null)
const visao = ref<'grade' | 'mapa'>(localStorage.getItem(CHAVE_VISAO) === 'mapa' ? 'mapa' : 'grade')
watch(visao, (v) => localStorage.setItem(CHAVE_VISAO, v))
const opcoesVisao = [
  { label: 'Grade', value: 'grade', icone: 'pi pi-th-large' },
  { label: 'Mapa', value: 'mapa', icone: 'pi pi-objects-column' },
]
/** Há ao menos uma vaga posicionada no mapa (senão a visão "Mapa" convida a montá-lo). */
const temMapa = computed(() => mapaConfigurado(planta.value))

/** Administrador configurando o mapa: o editor aparece no lugar do mapa, aqui no painel. */
const auth = useAuthStore()
const editandoMapa = ref(false)
function aoSalvarMapa(novo: MapaEstacionamento) {
  planta.value = novo
  editandoMapa.value = false
  visao.value = 'mapa'
}

// Os totalizadores do topo são os mesmos nas duas visões.
const visiveis = computed(() => filtrarPorTipo(mapa.value, tipo.value))
const resumo = computed(() => contarStatus(visiveis.value))
/** Ocupadas sobre as vagas utilizáveis (sem contar as em manutenção). */
const ocupacao = computed(() => {
  const utilizaveis = resumo.value.livre + resumo.value.ocupada
  return utilizaveis ? Math.round((resumo.value.ocupada / utilizaveis) * 100) : 0
})

async function carregar() {
  try {
    const [vagas, abertos, mapaSalvo] = await Promise.all([
      vagasApi.listar(),
      registrosApi.emAberto(),
      // Se o mapa não carregar, o painel continua funcionando (na visão em grade).
      mapaApi.obter().catch(() => planta.value),
      carregarPrecos(),
    ])
    mapa.value = montarMapa(vagas, abertos)
    planta.value = mapaSalvo
    erro.value = ''
  } catch (e) {
    erro.value = mensagemDeErro(e)
  } finally {
    carregado.value = true
  }
}

// Atualiza sozinho a cada 15 s (outro porteiro pode ter registrado algo).
useAtualizacaoPeriodica(carregar, 15_000)

function abrirEntrada(vaga: Vaga | null = null) {
  vagaParaEntrada.value = vaga
  entradaAberta.value = true
}

function clicarVaga(item: VagaNoMapa) {
  if (item.registro) {
    registroParaSaida.value = item.registro
  } else if (item.vaga.status === 'livre') {
    abrirEntrada(item.vaga)
  } else {
    toast.add({
      severity: 'warn',
      summary: `Vaga ${item.vaga.numero} em manutenção`,
      detail: item.vaga.observacoes ?? 'Indisponível para entrada.',
      life: 3500,
    })
  }
}

function rotuloAcessivel(item: VagaNoMapa): string {
  const base = `Vaga ${item.vaga.numero}, ${NOMES_TIPO[item.vaga.tipo]}, ${NOMES_STATUS_VAGA[item.vaga.status]}`
  return item.registro ? `${base}, ${item.registro.veiculo.placa}` : base
}
</script>

<template>
  <div class="painel">
    <div class="barra">
      <div class="estatisticas">
        <div class="estatistica livre">
          <span class="estatistica-icone"><i class="pi pi-check-circle" aria-hidden="true" /></span>
          <span class="estatistica-dados">
            <span class="estatistica-numero">{{ resumo.livre }}</span>
            <span class="estatistica-rotulo">Livres</span>
          </span>
        </div>
        <div class="estatistica ocupada">
          <span class="estatistica-icone"><i class="pi pi-car" aria-hidden="true" /></span>
          <span class="estatistica-dados">
            <span class="estatistica-numero">{{ resumo.ocupada }}</span>
            <span class="estatistica-rotulo">Ocupadas</span>
          </span>
        </div>
        <div class="estatistica manutencao">
          <span class="estatistica-icone"><i class="pi pi-wrench" aria-hidden="true" /></span>
          <span class="estatistica-dados">
            <span class="estatistica-numero">{{ resumo.manutencao }}</span>
            <span class="estatistica-rotulo">Manutenção</span>
          </span>
        </div>
        <div class="estatistica ocupacao">
          <span class="estatistica-dados">
            <span class="estatistica-numero">{{ ocupacao }}%</span>
            <span class="estatistica-rotulo">Ocupação</span>
          </span>
          <span class="barra-ocupacao" aria-hidden="true"><span :style="{ width: `${ocupacao}%` }" /></span>
        </div>
      </div>
    </div>

    <!-- Escondida durante a configuração do mapa (trocar de visão ali perderia as alterações). -->
    <div v-if="!editandoMapa" class="acoes">
      <SelectButton
      v-model="tipo"
      :options="opcoesTipo"
      option-label="label"
      option-value="value"
      :allow-empty="false"
      class="filtro"
      aria-label="Filtrar por tipo de vaga">
        <template #option="{ option }">
          <span class="com-icone"><IconeVeiculo v-if="option.value" :tipo="option.value" />{{ option.label }}</span>
        </template>
      </SelectButton>
      <div class="acoes-direita">
        <Button
          v-if="visao === 'mapa' && temMapa && auth.ehAdmin"
          label="Configurar mapa"
          icon="pi pi-cog"
          severity="secondary"
          outlined
          @click="editandoMapa = true"
        />
        <SelectButton
          v-model="visao"
          :options="opcoesVisao"
          option-label="label"
          option-value="value"
          :allow-empty="false"
          aria-label="Forma de exibir as vagas"
        >
          <template #option="{ option }">
            <span class="com-icone"><i :class="option.icone" aria-hidden="true" />{{ option.label }}</span>
          </template>
        </SelectButton>
        <Button label="Registrar entrada" icon="pi pi-plus" @click="abrirEntrada()" />
      </div>
    </div>

    <Message v-if="erro" severity="error" :closable="false">
      Não foi possível atualizar o painel: {{ erro }}
    </Message>

    <div v-if="!carregado" class="grade">
      <Skeleton v-for="n in 12" :key="n" height="6.5rem" />
    </div>

    <EditorMapa v-else-if="editandoMapa" @salvo="aoSalvarMapa" @fechar="editandoMapa = false" />

    <p v-else-if="visiveis.length === 0" class="texto-suave vazio">
      Nenhuma vaga cadastrada{{ tipo ? ` para ${NOMES_TIPO[tipo].toLowerCase()}` : '' }}.
    </p>

    <!-- Visão "Mapa" ainda sem mapa montado -->
    <div v-else-if="visao === 'mapa' && !temMapa" class="mapa-vazio">
      <i class="pi pi-objects-column" aria-hidden="true" />
      <strong>O mapa do estacionamento ainda não foi montado.</strong>
      <template v-if="auth.ehAdmin">
        <span class="texto-suave">Posicione as vagas, desenhe os corredores e marque a entrada e a saída.</span>
        <Button label="Montar mapa" icon="pi pi-cog" @click="editandoMapa = true" />
      </template>
      <span v-else class="texto-suave">Peça ao administrador para montá-lo. Enquanto isso, use a visão em grade.</span>
    </div>

    <MapaVagas
      v-else-if="visao === 'mapa'"
      :mapa="planta!"
      :itens="mapa"
      :tipo="tipo"
      :agora="agora"
      :valor-de="valorDe"
      @clicar="clicarVaga"
    />

    <div v-else class="grade">
      <button
        v-for="item in visiveis"
        :key="item.vaga.id"
        type="button"
        class="vaga"
        :class="item.vaga.status"
        :aria-label="rotuloAcessivel(item)"
        @click="clicarVaga(item)"
      >
        <span class="vaga-topo">
          <strong class="vaga-numero">{{ item.vaga.numero }}</strong>
          <span class="vaga-status-ponto" aria-hidden="true" />
        </span>
        <span class="vaga-tipo"><IconeVeiculo :tipo="item.vaga.tipo" tamanho="1.75rem" class="vaga-icone" />{{ NOMES_TIPO[item.vaga.tipo] }}</span>
        <template v-if="item.registro">
          <span class="placa-veiculo vaga-placa">{{ formatarPlaca(item.registro.veiculo.placa) }}</span>
          <span class="vaga-info" title="Tempo estacionado">
            <i class="pi pi-clock" aria-hidden="true" />
            <span class="cronometro">{{ formatarCronometro(agora - new Date(item.registro.entrada).getTime()) }}</span>
          </span>
          <span v-if="valorDe(item.registro, agora) !== null" class="vaga-valor" title="Valor se sair agora">
            <template v-if="item.registro.contratoId">Mensalista</template>
            <template v-else-if="valorDe(item.registro, agora) === 0">Tolerância</template>
            <template v-else>{{ formatarMoeda(valorDe(item.registro, agora)!) }}</template>
          </span>
        </template>
        <span v-else class="vaga-status">{{ NOMES_STATUS_VAGA[item.vaga.status] }}</span>
      </button>
    </div>

    <DialogoEntrada
      v-model:visible="entradaAberta"
      :vaga-inicial="vagaParaEntrada"
      @concluido="carregar"
    />
    <DialogoSaida v-model:registro="registroParaSaida" @concluido="carregar" />
  </div>
</template>

<style scoped>
.painel {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
.barra {
  display: block;
}

/* ---------- Estatísticas ---------- */
.estatisticas {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
}
.estatistica {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  padding: 1rem 1.125rem;
  border-radius: var(--vc-raio);
  background: var(--vc-cartao);
  border: 1px solid var(--vc-borda);
  box-shadow: var(--vc-sombra);
}
.estatistica-icone {
  display: grid;
  place-items: center;
  width: 2rem;
  flex-shrink: 0;
  font-size: 1.25rem;
}
.estatistica-dados {
  display: flex;
  flex-direction: column;
}
.estatistica-numero {
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}
.estatistica-rotulo {
  font-size: 0.85rem;
  color: var(--vc-texto-suave);
}
.estatistica.livre .estatistica-icone {
  color: var(--vc-livre);
}
.estatistica.ocupada .estatistica-icone {
  color: var(--vc-ocupada);
}
.estatistica.manutencao .estatistica-icone {
  color: var(--vc-manutencao);
}
.estatistica.ocupacao {
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
  gap: 0.5rem;
}
.barra-ocupacao {
  height: 6px;
  border-radius: 2px;
  background: var(--vc-hover);
  overflow: hidden;
}
.barra-ocupacao span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--p-primary-color);
}

/* ---------- Filtro + ação ---------- */
.acoes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}
.acoes-direita {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}
.filtro {
  flex-wrap: wrap;
}
/* No celular, os tipos ficam numa linha que rola para o lado. */
@media (max-width: 768px) {
  .filtro {
    flex-wrap: nowrap;
    max-width: 100%;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .filtro :deep(.p-togglebutton) {
    flex-shrink: 0;
  }
}

/* ---------- Grade de vagas ---------- */
.grade {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
  gap: 0.875rem;
}
.vaga {
  --cor: var(--vc-livre);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  min-height: 7.25rem;
  padding: 0.875rem;
  border-radius: var(--vc-raio);
  border: 1px solid var(--vc-borda);
  border-left: 4px solid var(--cor);
  background: var(--vc-cartao);
  color: var(--vc-texto);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.vaga:hover {
  background: var(--vc-hover);
}
.vaga:focus-visible {
  outline: 3px solid var(--p-primary-color);
  outline-offset: 2px;
}
.vaga.ocupada {
  --cor: var(--vc-ocupada);
}
.vaga.manutencao {
  --cor: var(--vc-manutencao);
}
.vaga-topo {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}
.vaga-numero {
  font-size: 1.125rem;
  font-weight: 600;
}
.vaga-status-ponto {
  width: 0.625rem;
  height: 0.625rem;
  border-radius: 50%;
  background: var(--cor);
}
.vaga-tipo {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  margin-top: 0.125rem;
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--vc-texto-suave);
}
/* Formato do ícone = tipo da vaga; cor = status (livre/ocupada/manutenção). */
.vaga-tipo :deep(.vaga-icone) {
  color: var(--cor);
}
.vaga-placa {
  margin-top: auto;
}
.vaga-info,
.vaga-status {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.825rem;
  font-weight: 500;
}
.vaga-info {
  color: var(--vc-ocupada-texto);
}
.cronometro,
.vaga-valor {
  font-variant-numeric: tabular-nums;
}
.vaga-valor {
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--vc-texto);
}
.vaga-status {
  margin-top: auto;
}
.vaga.livre .vaga-status {
  color: var(--vc-livre-texto);
}
.vaga.manutencao .vaga-status {
  color: var(--vc-manutencao-texto);
}
.vazio {
  padding: 3rem 0;
  text-align: center;
}
.mapa-vazio {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 2.5rem 1rem;
  border: 1px dashed var(--vc-borda);
  border-radius: var(--vc-raio);
  background: var(--vc-cartao);
  text-align: center;
}
.mapa-vazio > i {
  font-size: 1.75rem;
  color: var(--vc-texto-suave);
}
.mapa-vazio .p-button {
  margin-top: 0.5rem;
}

@media (max-width: 1100px) {
  .estatisticas {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 768px) {
  .estatisticas {
    gap: 0.625rem;
  }
  .estatistica {
    padding: 0.75rem;
    gap: 0.625rem;
  }
  .estatistica-icone {
    width: 2.25rem;
    height: 2.25rem;
    font-size: 1rem;
  }
  .estatistica-numero {
    font-size: 1.35rem;
  }
  .acoes-direita {
    width: 100%;
  }
  .acoes-direita > :deep(.p-button) {
    flex: 1 1 100%;
  }
  .grade {
    grid-template-columns: repeat(auto-fill, minmax(6.75rem, 1fr));
    gap: 0.5rem;
  }
  .vaga {
    min-height: 6.25rem;
    padding: 0.625rem;
  }
  .vaga-placa {
    font-size: 0.75rem;
  }
}
</style>
