<script setup lang="ts">
import { computed } from 'vue'
import type { MapaEstacionamento, RegistroDetalhado, TipoVeiculo } from '../../types'
import { formatarCronometro, formatarMoeda, formatarPlaca } from '../../utils/formatacao'
import { chave } from '../../utils/mapa-estacionamento'
import type { VagaNoMapa } from '../../utils/mapa-vagas'
import { NOMES_STATUS_VAGA, NOMES_TIPO } from '../../utils/rotulos'
import IconeVeiculo from '../IconeVeiculo.vue'

/**
 * Painel de vagas na visão "Mapa": a grade montada pelo administrador, com cada vaga
 * no seu lugar e as informações puxadas do sistema (número, tipo, status, placa, tempo e valor).
 */
const props = defineProps<{
  mapa: MapaEstacionamento
  /** Todas as vagas, cada uma com o registro em aberto (se ocupada). */
  itens: VagaNoMapa[]
  /** Filtro de tipo do painel: as vagas de outros tipos ficam apagadas. */
  tipo: TipoVeiculo | null
  agora: number
  valorDe: (registro: RegistroDetalhado, agora: number) => number | null
}>()
const emit = defineEmits<{ clicar: [item: VagaNoMapa] }>()

const porVagaId = computed(() => new Map(props.itens.map((i) => [i.vaga.id, i])))

/** Quadro a quadro, em ordem de leitura, com o que desenhar em cada um. */
const quadros = computed(() => {
  const celulas = new Map(props.mapa.celulas.map((c) => [chave(c.linha, c.coluna), c]))
  const lista = []
  for (let linha = 0; linha < props.mapa.linhas; linha++) {
    for (let coluna = 0; coluna < props.mapa.colunas; coluna++) {
      const celula = celulas.get(chave(linha, coluna))
      const item = celula?.vagaId ? porVagaId.value.get(celula.vagaId) : undefined
      lista.push({ id: chave(linha, coluna), tipo: celula?.tipo ?? 'vazio', item })
    }
  }
  return lista
})

/** Vagas cadastradas que o administrador ainda não colocou no mapa. */
const foraDoMapa = computed(() => {
  const noMapa = new Set(props.mapa.celulas.map((c) => c.vagaId))
  return props.itens.filter((i) => !noMapa.has(i.vaga.id) && (!props.tipo || i.vaga.tipo === props.tipo))
})

function apagada(item: VagaNoMapa): boolean {
  return !!props.tipo && item.vaga.tipo !== props.tipo
}

function rotulo(item: VagaNoMapa): string {
  const base = `Vaga ${item.vaga.numero}, ${NOMES_TIPO[item.vaga.tipo]}, ${NOMES_STATUS_VAGA[item.vaga.status]}`
  return item.registro ? `${base}, ${item.registro.veiculo.placa}` : base
}

function valor(registro: RegistroDetalhado): string | null {
  if (registro.contratoId) return 'Mensalista'
  const v = props.valorDe(registro, props.agora)
  if (v === null) return null
  return v === 0 ? 'Tolerância' : formatarMoeda(v)
}
</script>

<template>
  <div class="mapa-rolagem">
    <div class="mapa" :style="{ '--colunas': mapa.colunas }" role="group" aria-label="Mapa do estacionamento">
      <template v-for="q in quadros" :key="q.id">
        <button
          v-if="q.tipo === 'vaga' && q.item"
          type="button"
          class="quadro vaga"
          :class="[q.item.vaga.status, { apagada: apagada(q.item) }]"
          :aria-label="rotulo(q.item)"
          :title="rotulo(q.item)"
          @click="emit('clicar', q.item)"
        >
          <span class="vaga-topo">
            <strong class="vaga-numero">{{ q.item.vaga.numero }}</strong>
            <IconeVeiculo :tipo="q.item.vaga.tipo" class="vaga-icone" />
          </span>
          <template v-if="q.item.registro">
            <span class="vaga-placa">{{ formatarPlaca(q.item.registro.veiculo.placa) }}</span>
            <span class="vaga-tempo">{{ formatarCronometro(agora - new Date(q.item.registro.entrada).getTime()) }}</span>
            <span v-if="valor(q.item.registro)" class="vaga-valor">{{ valor(q.item.registro) }}</span>
          </template>
          <span v-else class="vaga-status">{{ NOMES_STATUS_VAGA[q.item.vaga.status] }}</span>
        </button>
        <div v-else-if="q.tipo === 'corredor'" class="quadro via" aria-hidden="true" />
        <div v-else-if="q.tipo === 'entrada'" class="quadro via marcacao" title="Entrada">
          <i class="pi pi-sign-in" aria-hidden="true" /><span>Entrada</span>
        </div>
        <div v-else-if="q.tipo === 'saida'" class="quadro via marcacao" title="Saída">
          <i class="pi pi-sign-out" aria-hidden="true" /><span>Saída</span>
        </div>
        <div v-else class="quadro" aria-hidden="true" />
      </template>
    </div>
  </div>

  <div v-if="foraDoMapa.length" class="fora">
    <span class="texto-suave">Fora do mapa:</span>
    <button
      v-for="i in foraDoMapa"
      :key="i.vaga.id"
      type="button"
      class="fora-vaga"
      :class="i.vaga.status"
      :aria-label="rotulo(i)"
      @click="emit('clicar', i)"
    >
      {{ i.vaga.numero }}<template v-if="i.registro"> · {{ formatarPlaca(i.registro.veiculo.placa) }}</template>
    </button>
  </div>
</template>

<style scoped>
.mapa-rolagem {
  overflow: auto;
  border: 1px solid var(--vc-borda);
  border-radius: var(--vc-raio);
  background: var(--vc-cartao);
  padding: 0.5rem;
}
.mapa {
  /* Colunas se ajustam à largura disponível (entre o mínimo e o máximo); rola só se não couber. */
  --minimo: 5.75rem;
  display: grid;
  grid-template-columns: repeat(var(--colunas), minmax(var(--minimo), 8.5rem));
  grid-auto-rows: 6.25rem;
}
.quadro {
  min-width: 0;
}

/* Corredor, entrada e saída preenchem o quadro inteiro: quadros vizinhos formam uma faixa. */
.via {
  background: var(--vc-hover);
}
.marcacao {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.2rem;
  color: var(--p-primary-color);
  font-size: 0.8rem;
  font-weight: 600;
}
.marcacao i {
  font-size: 1.1rem;
}

/* Vaga: recuada dentro do quadro, com a cor do status na borda esquerda. */
.vaga {
  --cor: var(--vc-livre);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.1rem;
  margin: 3px;
  padding: 0.4rem 0.5rem;
  border: 1px solid var(--vc-borda);
  border-left: 4px solid var(--cor);
  border-radius: var(--vc-raio-sm);
  background: var(--vc-cartao);
  color: var(--vc-texto);
  font: inherit;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
}
.vaga:hover {
  background: var(--vc-hover);
}
.vaga:focus-visible {
  outline: 2px solid var(--p-primary-color);
  outline-offset: 1px;
}
.vaga.ocupada {
  --cor: var(--vc-ocupada);
}
.vaga.manutencao {
  --cor: var(--vc-manutencao);
}
.vaga.apagada {
  opacity: 0.3;
}
.vaga-topo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}
.vaga-numero {
  font-size: 0.95rem;
  font-weight: 600;
}
.vaga-icone {
  color: var(--cor);
  font-size: 1.05rem;
}
.vaga-placa {
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.04em;
}
.vaga-tempo,
.vaga-valor {
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.vaga-tempo {
  color: var(--vc-ocupada-texto);
}
.vaga-valor {
  font-weight: 600;
}
.vaga-status {
  margin-top: auto;
  font-size: 0.75rem;
}
.vaga.livre .vaga-status {
  color: var(--vc-livre-texto);
}
.vaga.manutencao .vaga-status {
  color: var(--vc-manutencao-texto);
}

/* Vagas sem lugar no mapa */
.fora {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.875rem;
}
.fora-vaga {
  --cor: var(--vc-livre);
  padding: 0.2rem 0.5rem;
  border: 1px solid var(--vc-borda);
  border-left: 3px solid var(--cor);
  border-radius: var(--vc-raio-sm);
  background: var(--vc-cartao);
  color: var(--vc-texto);
  font: inherit;
  cursor: pointer;
}
.fora-vaga.ocupada {
  --cor: var(--vc-ocupada);
}
.fora-vaga.manutencao {
  --cor: var(--vc-manutencao);
}

@media (max-width: 768px) {
  .vaga {
    padding: 0.3rem 0.375rem;
  }
  .vaga-placa,
  .vaga-tempo,
  .vaga-valor,
  .vaga-status {
    font-size: 0.7rem;
  }
}
</style>
