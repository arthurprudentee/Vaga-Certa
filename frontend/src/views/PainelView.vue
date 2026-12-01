<script setup lang="ts">
import Button from 'primevue/button'
import Message from 'primevue/message'
import SelectButton from 'primevue/selectbutton'
import Skeleton from 'primevue/skeleton'
import { useToast } from 'primevue/usetoast'
import { computed, ref } from 'vue'
import DialogoEntrada from '../components/operacao/DialogoEntrada.vue'
import DialogoSaida from '../components/operacao/DialogoSaida.vue'
import { minutosDesde, useAgora, useAtualizacaoPeriodica } from '../composables/uteis'
import { mensagemDeErro } from '../services/api'
import { registrosApi, vagasApi } from '../services/recursos'
import type { RegistroDetalhado, TipoVeiculo, Vaga } from '../types'
import { formatarDuracao, formatarPlaca } from '../utils/formatacao'
import { contarStatus, filtrarPorTipo, montarMapa, type VagaNoMapa } from '../utils/mapa-vagas'
import { NOMES_STATUS_VAGA, NOMES_TIPO, TIPOS_VEICULO } from '../utils/rotulos'

const toast = useToast()
const agora = useAgora()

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

const visiveis = computed(() => filtrarPorTipo(mapa.value, tipo.value))
const resumo = computed(() => contarStatus(visiveis.value))

async function carregar() {
  try {
    const [vagas, abertos] = await Promise.all([vagasApi.listar(), registrosApi.emAberto()])
    mapa.value = montarMapa(vagas, abertos)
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
      <div class="contadores">
        <div class="contador livre">
          <span class="numero">{{ resumo.livre }}</span><span>livres</span>
        </div>
        <div class="contador ocupada">
          <span class="numero">{{ resumo.ocupada }}</span><span>ocupadas</span>
        </div>
        <div class="contador manutencao">
          <span class="numero">{{ resumo.manutencao }}</span><span>manutenção</span>
        </div>
      </div>
      <Button label="Registrar entrada" icon="pi pi-plus" @click="abrirEntrada()" />
    </div>

    <SelectButton
      v-model="tipo"
      :options="opcoesTipo"
      option-label="label"
      option-value="value"
      :allow-empty="false"
      class="filtro"
      aria-label="Filtrar por tipo de vaga"
    />

    <Message v-if="erro" severity="error" :closable="false">
      Não foi possível atualizar o painel: {{ erro }}
    </Message>

    <div v-if="!carregado" class="grade">
      <Skeleton v-for="n in 12" :key="n" height="6.5rem" />
    </div>

    <p v-else-if="visiveis.length === 0" class="texto-suave vazio">
      Nenhuma vaga cadastrada{{ tipo ? ` para ${NOMES_TIPO[tipo].toLowerCase()}` : '' }}.
    </p>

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
          <span class="vaga-tipo">{{ NOMES_TIPO[item.vaga.tipo] }}</span>
        </span>
        <template v-if="item.registro">
          <span class="vaga-placa">{{ formatarPlaca(item.registro.veiculo.placa) }}</span>
          <span class="vaga-info">
            <i class="pi pi-clock" aria-hidden="true" />
            {{ formatarDuracao(minutosDesde(item.registro.entrada, agora)) }}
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
  gap: 1rem;
}
.barra {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}
.contadores {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.contador {
  display: flex;
  align-items: baseline;
  gap: 0.375rem;
  padding: 0.5rem 0.875rem;
  border-radius: var(--p-border-radius-md);
  background: var(--p-surface-0);
  border: 1px solid var(--p-surface-200);
  border-left-width: 4px;
  font-size: 0.9rem;
}
.contador .numero {
  font-size: 1.375rem;
  font-weight: 700;
}
.contador.livre {
  border-left-color: var(--p-green-500);
}
.contador.ocupada {
  border-left-color: var(--p-red-500);
}
.contador.manutencao {
  border-left-color: var(--p-amber-500);
}
.filtro {
  flex-wrap: wrap;
}

.grade {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
  gap: 0.75rem;
}
.vaga {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  min-height: 6.5rem;
  padding: 0.75rem;
  border-radius: var(--p-border-radius-lg);
  border: 2px solid transparent;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    transform 0.1s,
    box-shadow 0.1s;
}
.vaga:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgb(0 0 0 / 0.08);
}
.vaga:focus-visible {
  outline: 3px solid var(--p-primary-color);
  outline-offset: 2px;
}
.vaga.livre {
  background: var(--p-green-50);
  border-color: var(--p-green-300);
  color: var(--p-green-900);
}
.vaga.ocupada {
  background: var(--p-red-50);
  border-color: var(--p-red-300);
  color: var(--p-red-900);
}
.vaga.manutencao {
  background: var(--p-amber-50);
  border-color: var(--p-amber-300);
  color: var(--p-amber-900);
  border-style: dashed;
}
.vaga-topo {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  width: 100%;
  gap: 0.25rem;
}
.vaga-numero {
  font-size: 1.125rem;
}
.vaga-tipo {
  font-size: 0.75rem;
  opacity: 0.8;
}
.vaga-placa {
  font-weight: 700;
  letter-spacing: 0.04em;
  margin-top: auto;
}
.vaga-info,
.vaga-status {
  font-size: 0.85rem;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}
.vaga-status {
  margin-top: auto;
  font-weight: 500;
}
.vazio {
  padding: 2rem 0;
  text-align: center;
}

@media (max-width: 768px) {
  .barra > :deep(.p-button) {
    width: 100%;
  }
  .grade {
    grid-template-columns: repeat(auto-fill, minmax(6.75rem, 1fr));
    gap: 0.5rem;
  }
  .vaga {
    min-height: 5.75rem;
    padding: 0.625rem;
  }
}
</style>
