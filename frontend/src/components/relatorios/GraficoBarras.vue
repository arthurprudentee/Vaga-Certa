<script setup lang="ts">
import SelectButton from 'primevue/selectbutton'
import { computed, ref } from 'vue'
import { useTelaPequena } from '../../composables/uteis'
import { marcasDoEixo } from '../../utils/relatorios'

/**
 * Gráfico de colunas (1 ou 2 séries) feito em HTML/CSS.
 * Passar o mouse ou o foco do teclado numa coluna mostra os valores; o botão
 * "Tabela" mostra os mesmos números sem depender do gráfico nem de cores.
 */
const props = withDefaults(
  defineProps<{
    /** Rótulo curto de cada coluna (eixo horizontal). */
    categorias: string[]
    /** Rótulo completo de cada coluna (dica e tabela); padrão: o curto. */
    detalhes?: string[] | undefined
    /** Até 2 séries; a 1ª usa a cor 1 e a 2ª a cor 2, sempre nessa ordem. */
    series: { nome: string; valores: number[] }[]
    formatar?: (valor: number) => string
    /** Cabeçalho da coluna de categorias na tabela. */
    rotuloCategoria: string
    altura?: number
    /** Valores inteiros (contagens): o eixo não mostra frações. */
    inteiros?: boolean
  }>(),
  { formatar: (v: number) => v.toLocaleString('pt-BR'), altura: 220 },
)

const telaPequena = useTelaPequena()
const modo = ref<'grafico' | 'tabela'>('grafico')
const MODOS = [
  { valor: 'grafico', rotulo: 'Gráfico', icone: 'pi pi-chart-bar' },
  { valor: 'tabela', rotulo: 'Tabela', icone: 'pi pi-table' },
]
const ativa = ref<number | null>(null)

const marcas = computed(() =>
  marcasDoEixo(Math.max(0, ...props.series.flatMap((s) => s.valores)), 4, props.inteiros ? 1 : 0),
)
const topo = computed(() => marcas.value[marcas.value.length - 1])
const percentual = (valor: number) => `${(Math.max(0, valor) / topo.value) * 100}%`

const detalhe = (i: number) => props.detalhes?.[i] ?? props.categorias[i]

/** Mostra só alguns rótulos no eixo quando há colunas demais para caberem. */
const passoRotulos = computed(() => Math.max(1, Math.ceil(props.categorias.length / (telaPequena.value ? 6 : 14))))

/** Dica alinhada à esquerda/direita nas pontas, para não sair do quadro. */
function alinhamentoDica(i: number): string {
  const posicao = (i + 0.5) / props.categorias.length
  return posicao < 0.2 ? 'esquerda' : posicao > 0.8 ? 'direita' : ''
}

function descricaoAcessivel(i: number): string {
  return `${detalhe(i)}: ${props.series.map((s) => `${s.nome} ${props.formatar(s.valores[i] ?? 0)}`).join(', ')}`
}
</script>

<template>
  <div class="grafico-barras">
    <div class="controles">
      <ul v-if="series.length > 1" class="legenda" aria-label="Legenda">
        <li v-for="(s, k) in series" :key="s.nome">
          <span class="chave" :class="`serie-${k + 1}`" aria-hidden="true" />{{ s.nome }}
        </li>
      </ul>
      <SelectButton
        v-model="modo"
        :options="MODOS"
        option-value="valor"
        option-label="rotulo"
        :allow-empty="false"
        size="small"
        class="modo nao-imprimir"
        aria-label="Ver como"
      />
    </div>

    <div v-if="modo === 'grafico'" class="area" :style="{ height: `${altura}px` }">
      <div class="eixo-y" aria-hidden="true">
        <span v-for="m in marcas" :key="m" :style="{ bottom: percentual(m) }">{{ formatar(m) }}</span>
      </div>
      <div class="plot">
        <span v-for="m in marcas" :key="m" class="grade" :style="{ bottom: percentual(m) }" aria-hidden="true" />
        <div class="colunas" role="list">
          <div
            v-for="(_, i) in categorias"
            :key="i"
            class="coluna"
            :class="{ ativa: ativa === i }"
            role="listitem"
            tabindex="0"
            :aria-label="descricaoAcessivel(i)"
            @pointerenter="ativa = i"
            @pointerleave="ativa = null"
            @focus="ativa = i"
            @blur="ativa = null"
          >
            <span class="barras">
              <span
                v-for="(s, k) in series"
                :key="s.nome"
                class="barra"
                :class="`serie-${k + 1}`"
                :style="{ height: percentual(s.valores[i] ?? 0) }"
              />
            </span>
            <div v-if="ativa === i" class="dica" :class="alinhamentoDica(i)" role="tooltip">
              <span class="dica-titulo">{{ detalhe(i) }}</span>
              <span v-for="(s, k) in series" :key="s.nome" class="dica-linha">
                <span class="chave-linha" :class="`serie-${k + 1}`" aria-hidden="true" />
                <strong>{{ formatar(s.valores[i] ?? 0) }}</strong>
                <span class="texto-suave">{{ s.nome }}</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div v-if="modo === 'grafico'" class="eixo-x" aria-hidden="true">
      <span v-for="(c, i) in categorias" :key="i">{{ i % passoRotulos === 0 ? c : '' }}</span>
    </div>

    <div v-else class="tabela-rolagem">
      <table class="tabela-simples">
        <thead>
          <tr>
            <th>{{ rotuloCategoria }}</th>
            <th v-for="s in series" :key="s.nome" class="numero">{{ s.nome }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(_, i) in categorias" :key="i">
            <td>{{ detalhe(i) }}</td>
            <td v-for="s in series" :key="s.nome" class="numero">{{ formatar(s.valores[i] ?? 0) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.grafico-barras {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  --largura-eixo: 4.75rem;
}
.controles {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}
.modo {
  margin-left: auto;
}
.legenda {
  display: flex;
  gap: 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.8125rem;
}
.legenda li {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
.chave {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 2px;
}

/* Cores das séries: ordem fixa (1 = azul, 2 = laranja), passos próprios no tema escuro. */
.serie-1 {
  background: var(--vc-serie-1);
}
.serie-2 {
  background: var(--vc-serie-2);
}

.area {
  display: flex;
  position: relative;
  /* espaço para a dica acima da coluna mais alta */
  margin-top: 0.5rem;
}
.eixo-y {
  position: relative;
  width: var(--largura-eixo);
  flex-shrink: 0;
  font-size: 0.75rem;
  color: var(--vc-texto-suave);
  font-variant-numeric: tabular-nums;
}
.eixo-y span {
  position: absolute;
  right: 0.5rem;
  transform: translateY(50%);
  white-space: nowrap;
}
.plot {
  position: relative;
  flex: 1;
  min-width: 0;
}
.grade {
  position: absolute;
  left: 0;
  right: 0;
  height: 1px;
  background: var(--vc-borda);
}
.colunas {
  position: absolute;
  inset: 0;
  display: flex;
}
.coluna {
  position: relative;
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 0 1px;
  outline: none;
  cursor: default;
}
.coluna.ativa,
.coluna:focus-visible {
  background: var(--vc-hover);
}
.coluna:focus-visible {
  box-shadow: inset 0 0 0 2px var(--p-primary-color);
}
.barras {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 2px;
  width: 100%;
  height: 100%;
}
.barra {
  flex: 0 1 24px;
  min-width: 1px;
  border-radius: 4px 4px 0 0;
}
.coluna.ativa .barra {
  filter: brightness(1.12);
}

.dica {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translate(-50%, calc(-100% - 0.25rem));
  z-index: 5;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-width: 8rem;
  padding: 0.5rem 0.625rem;
  border-radius: var(--vc-raio-sm);
  background: var(--vc-cartao);
  border: 1px solid var(--vc-borda);
  box-shadow: var(--vc-sombra-elevada);
  font-size: 0.8125rem;
  white-space: nowrap;
  pointer-events: none;
}
.dica.esquerda {
  left: 0;
  transform: translate(0, calc(-100% - 0.25rem));
}
.dica.direita {
  left: auto;
  right: 0;
  transform: translate(0, calc(-100% - 0.25rem));
}
.dica-titulo {
  color: var(--vc-texto-suave);
}
.dica-linha {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
.dica-linha strong {
  font-variant-numeric: tabular-nums;
}
.chave-linha {
  width: 0.75rem;
  height: 2px;
}

.eixo-x {
  display: flex;
  margin-left: var(--largura-eixo);
  font-size: 0.75rem;
  color: var(--vc-texto-suave);
}
.eixo-x span {
  flex: 1 1 0;
  min-width: 0;
  text-align: center;
  white-space: nowrap;
  overflow: visible;
}

.tabela-rolagem {
  max-height: 22rem;
  overflow-y: auto;
}
.tabela-simples {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}
.tabela-simples th,
.tabela-simples td {
  padding: 0.4rem 0.5rem;
  border-bottom: 1px solid var(--vc-borda);
  text-align: left;
}
.tabela-simples th {
  position: sticky;
  top: 0;
  background: var(--vc-cartao);
  font-weight: 600;
}
.numero {
  text-align: right !important;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 768px) {
  .grafico-barras {
    --largura-eixo: 3.75rem;
  }
}
</style>
