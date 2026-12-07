<script setup lang="ts">
import Button from 'primevue/button'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import SelectButton from 'primevue/selectbutton'
import Skeleton from 'primevue/skeleton'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import IconeVeiculo from '../IconeVeiculo.vue'
import { mensagemDeErro } from '../../services/api'
import { mapaApi, vagasApi } from '../../services/recursos'
import type { CelulaMapa, MapaEstacionamento, Vaga } from '../../types'
import {
  aplicar,
  chave,
  indexar,
  MAXIMO_LADO,
  mesmoMapa,
  posicionarRestantes,
  redimensionar,
  vagasForaDoMapa,
  type Ferramenta,
} from '../../utils/mapa-estacionamento'
import { NOMES_TIPO } from '../../utils/rotulos'

/**
 * Editor do mapa do estacionamento, aberto no Painel de vagas (botão "Configurar mapa",
 * só para o administrador). Nada é gravado até "Salvar mapa".
 */
const emit = defineEmits<{ salvo: [mapa: MapaEstacionamento]; fechar: [] }>()

const toast = useToast()
const confirm = useConfirm()

type NomeFerramenta = 'vaga' | 'corredor' | 'entrada' | 'saida' | 'apagar'
const FERRAMENTAS: { value: NomeFerramenta; label: string; icone: string; dica: string }[] = [
  { value: 'vaga', label: 'Vaga', icone: 'pi pi-car', dica: 'Escolha uma vaga na lista (ou clique numa vaga do mapa para movê-la) e clique no quadro.' },
  { value: 'corredor', label: 'Corredor', icone: 'pi pi-arrows-h', dica: 'Clique ou arraste sobre os quadros para desenhar o corredor.' },
  { value: 'entrada', label: 'Entrada', icone: 'pi pi-sign-in', dica: 'Clique no quadro onde fica a entrada.' },
  { value: 'saida', label: 'Saída', icone: 'pi pi-sign-out', dica: 'Clique no quadro onde fica a saída.' },
  { value: 'apagar', label: 'Apagar', icone: 'pi pi-eraser', dica: 'Clique ou arraste para esvaziar quadros.' },
]

const vagas = ref<Vaga[]>([])
const salvo = ref<MapaEstacionamento | null>(null)
const linhas = ref(6)
const colunas = ref(10)
const celulas = ref<CelulaMapa[]>([])
const carregando = ref(true)
const salvando = ref(false)
const erro = ref('')

const ferramenta = ref<NomeFerramenta>('vaga')
/** Vaga escolhida para colocar (da lista) ou mover (clicada no mapa). */
const selecionada = ref<string | null>(null)
/** Botão do mouse/dedo pressionado com corredor, entrada, saída ou apagar: pinta ao passar. */
const pintando = ref(false)

const vagaPorId = computed(() => new Map(vagas.value.map((v) => [v.id, v])))
const porPosicao = computed(() => indexar(celulas.value))
const foraDoMapa = computed(() => vagasForaDoMapa(vagas.value, celulas.value))
const dica = computed(() => FERRAMENTAS.find((f) => f.value === ferramenta.value)!.dica)
const rascunho = computed<MapaEstacionamento>(() => ({
  linhas: linhas.value,
  colunas: colunas.value,
  celulas: celulas.value,
}))
const alterado = computed(() => !!salvo.value && !mesmoMapa(salvo.value, rascunho.value))

const quadros = computed(() => {
  const lista = []
  for (let linha = 0; linha < linhas.value; linha++) {
    for (let coluna = 0; coluna < colunas.value; coluna++) {
      const celula = porPosicao.value.get(chave(linha, coluna))
      lista.push({
        linha,
        coluna,
        celula,
        vaga: celula?.vagaId ? vagaPorId.value.get(celula.vagaId) : undefined,
      })
    }
  }
  return lista
})

// ---------- Carregar e salvar ----------

function usar(mapa: MapaEstacionamento) {
  salvo.value = mapa
  linhas.value = mapa.linhas
  colunas.value = mapa.colunas
  celulas.value = [...mapa.celulas]
  selecionada.value = null
}

onMounted(async () => {
  try {
    const [listaVagas, mapa] = await Promise.all([vagasApi.listar(), mapaApi.obter()])
    vagas.value = listaVagas
    usar(mapa)
  } catch (e) {
    erro.value = mensagemDeErro(e)
  } finally {
    carregando.value = false
  }
})

async function salvar() {
  salvando.value = true
  try {
    const mapa = await mapaApi.salvar(rascunho.value)
    usar(mapa)
    toast.add({ severity: 'success', summary: 'Mapa salvo', life: 3000 })
    emit('salvo', mapa)
  } catch (e) {
    toast.add({ severity: 'error', summary: 'Não foi possível salvar', detail: mensagemDeErro(e), life: 6000 })
  } finally {
    salvando.value = false
  }
}

/** Fecha o editor; com alterações pendentes, pergunta antes de descartar. */
function cancelar() {
  if (!alterado.value) return emit('fechar')
  confirm.require({
    header: 'Descartar alterações?',
    message: 'As mudanças feitas no mapa ainda não foram salvas e serão perdidas.',
    icon: 'pi pi-exclamation-triangle',
    acceptProps: { label: 'Descartar', severity: 'danger' },
    rejectProps: { label: 'Continuar editando', severity: 'secondary', outlined: true },
    accept: () => emit('fechar'),
  })
}

function limpar() {
  confirm.require({
    header: 'Limpar o mapa?',
    message: 'Todas as vagas, corredores, entradas e saídas saem do mapa. Nada é gravado até você clicar em Salvar.',
    icon: 'pi pi-exclamation-triangle',
    acceptProps: { label: 'Limpar', severity: 'danger' },
    rejectProps: { label: 'Voltar', severity: 'secondary', outlined: true },
    accept: () => {
      celulas.value = []
      selecionada.value = null
    },
  })
}

function posicionar() {
  const r = posicionarRestantes(celulas.value, vagas.value, linhas.value, colunas.value)
  celulas.value = r.celulas
  selecionada.value = null
  if (r.semEspaco) {
    toast.add({
      severity: 'warn',
      summary: `${r.semEspaco} vaga(s) não couberam`,
      detail: 'Aumente o número de linhas ou colunas e tente de novo.',
      life: 5000,
    })
  }
}

// Diminuir a grade descarta o que ficar de fora (dá para desfazer em "Descartar alterações").
watch([linhas, colunas], ([l, c]) => {
  if (!l || !c) return
  const r = redimensionar(celulas.value, l, c)
  if (r.descartados) {
    celulas.value = r.celulas
    toast.add({
      severity: 'info',
      summary: `${r.descartados} item(ns) saíram do mapa`,
      detail: 'Ficaram fora da grade menor. "Cancelar" desfaz (sem salvar).',
      life: 4000,
    })
  }
})

// ---------- Edição dos quadros ----------

function ferramentaAtual(): Ferramenta | null {
  if (ferramenta.value === 'vaga') return selecionada.value ? { tipo: 'vaga', vagaId: selecionada.value } : null
  return { tipo: ferramenta.value }
}

function aoPressionar(linha: number, coluna: number, e: PointerEvent) {
  if (ferramenta.value !== 'vaga') {
    pintando.value = true
    // Libera o "arrastar pintando" também no toque (senão o navegador prende o dedo no 1º quadro).
    const alvo = e.target as Element
    if (alvo.hasPointerCapture?.(e.pointerId)) alvo.releasePointerCapture(e.pointerId)
  }
  usarNoQuadro(linha, coluna)
}

/** Enter no quadro (teclado): mesmo efeito do clique, sem o modo "pintar arrastando". */
function aoTeclar(linha: number, coluna: number) {
  usarNoQuadro(linha, coluna)
}

function usarNoQuadro(linha: number, coluna: number) {
  if (ferramenta.value !== 'vaga') {
    celulas.value = aplicar(celulas.value, linha, coluna, ferramentaAtual()!)
    return
  }
  const aqui = porPosicao.value.get(chave(linha, coluna))
  // Clicou numa vaga do mapa sem ter outra escolhida (ou nela mesma): escolhe para mover.
  if (aqui?.tipo === 'vaga' && (!selecionada.value || selecionada.value === aqui.vagaId)) {
    selecionada.value = selecionada.value === aqui.vagaId ? null : aqui.vagaId!
    return
  }
  if (!selecionada.value) return
  colocarVaga(selecionada.value, linha, coluna)
}

function colocarVaga(vagaId: string, linha: number, coluna: number) {
  const vinhaDaLista = foraDoMapa.value.some((v) => v.id === vagaId)
  celulas.value = aplicar(celulas.value, linha, coluna, { tipo: 'vaga', vagaId })
  // Vinda da lista: já escolhe a próxima, para posicionar várias em sequência.
  selecionada.value = vinhaDaLista ? (foraDoMapa.value[0]?.id ?? null) : null
}

function aoPassar(linha: number, coluna: number) {
  if (pintando.value && ferramenta.value !== 'vaga') {
    celulas.value = aplicar(celulas.value, linha, coluna, ferramentaAtual()!)
  }
}

function pararDePintar() {
  pintando.value = false
}

function escolherDaLista(vagaId: string) {
  ferramenta.value = 'vaga'
  selecionada.value = selecionada.value === vagaId ? null : vagaId
}

// Arrastar e soltar (computador): da lista ou de um quadro para outro.
function aoArrastar(vagaId: string, e: DragEvent) {
  e.dataTransfer?.setData('text/plain', vagaId)
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
}
function aoSoltar(linha: number, coluna: number, e: DragEvent) {
  const vagaId = e.dataTransfer?.getData('text/plain')
  if (vagaId && vagaPorId.value.has(vagaId)) {
    ferramenta.value = 'vaga'
    colocarVaga(vagaId, linha, coluna)
  }
}

watch(ferramenta, (f) => {
  if (f !== 'vaga') selecionada.value = null
})

// ---------- Não perder alterações ----------

function avisarAoFechar(e: BeforeUnloadEvent) {
  if (alterado.value) e.preventDefault()
}
onMounted(() => {
  window.addEventListener('pointerup', pararDePintar)
  window.addEventListener('beforeunload', avisarAoFechar)
})
onUnmounted(() => {
  window.removeEventListener('pointerup', pararDePintar)
  window.removeEventListener('beforeunload', avisarAoFechar)
})
onBeforeRouteLeave(() =>
  alterado.value ? window.confirm('O mapa tem alterações não salvas. Sair mesmo assim?') : true,
)

function rotuloQuadro(q: (typeof quadros.value)[number]): string {
  const onde = `linha ${q.linha + 1}, coluna ${q.coluna + 1}`
  if (q.vaga) return `Vaga ${q.vaga.numero} (${NOMES_TIPO[q.vaga.tipo]}), ${onde}`
  if (q.celula) return `${FERRAMENTAS.find((f) => f.value === q.celula!.tipo)!.label}, ${onde}`
  return `Quadro vazio, ${onde}`
}
</script>

<template>
  <section class="editor" aria-labelledby="titulo-editor">
    <div class="cabecalho">
      <h2 id="titulo-editor"><i class="pi pi-cog" aria-hidden="true" /> Configurar mapa</h2>
      <span class="texto-suave">Monte a planta do estacionamento: vagas, corredores, entrada e saída.</span>
    </div>

    <Message v-if="erro" severity="error" :closable="false">Não foi possível carregar: {{ erro }}</Message>

    <div v-if="carregando" class="carregando">
      <Skeleton height="3rem" />
      <Skeleton height="22rem" />
    </div>

    <template v-else-if="salvo">
      <!-- Tamanho, ferramentas e ações -->
      <div class="barra">
        <div class="tamanho">
          <label for="linhas">Linhas</label>
          <InputNumber v-model="linhas" input-id="linhas" :min="1" :max="MAXIMO_LADO" show-buttons button-layout="horizontal" :allow-empty="false" class="numero" />
          <label for="colunas">Colunas</label>
          <InputNumber v-model="colunas" input-id="colunas" :min="1" :max="MAXIMO_LADO" show-buttons button-layout="horizontal" :allow-empty="false" class="numero" />
        </div>
        <SelectButton
          v-model="ferramenta"
          :options="FERRAMENTAS"
          option-label="label"
          option-value="value"
          :allow-empty="false"
          aria-label="Ferramenta"
          class="ferramentas"
        >
          <template #option="{ option }">
            <span class="com-icone"><i :class="option.icone" aria-hidden="true" />{{ option.label }}</span>
          </template>
        </SelectButton>
      </div>

      <p class="texto-suave dica"><i class="pi pi-info-circle" aria-hidden="true" /> {{ dica }}</p>

      <div class="area">
        <!-- Vagas ainda sem lugar -->
        <aside class="lista">
          <div class="lista-topo">
            <strong>Fora do mapa ({{ foraDoMapa.length }})</strong>
            <Button
              v-if="foraDoMapa.length"
              label="Posicionar todas"
              icon="pi pi-th-large"
              size="small"
              severity="secondary"
              outlined
              title="Coloca as vagas que faltam nos quadros vazios, linha por linha"
              @click="posicionar"
            />
          </div>
          <p v-if="!vagas.length" class="texto-suave">Nenhuma vaga cadastrada. Cadastre em Administração › Vagas.</p>
          <p v-else-if="!foraDoMapa.length" class="texto-suave">Todas as vagas estão no mapa.</p>
          <div class="chips">
            <button
              v-for="v in foraDoMapa"
              :key="v.id"
              type="button"
              class="chip"
              :class="{ selecionada: selecionada === v.id }"
              draggable="true"
              :aria-pressed="selecionada === v.id"
              @click="escolherDaLista(v.id)"
              @dragstart="aoArrastar(v.id, $event)"
            >
              <IconeVeiculo :tipo="v.tipo" />{{ v.numero }}
            </button>
          </div>
        </aside>

        <!-- Grade -->
        <div class="grade-rolagem">
          <div
            class="grade"
            :class="{ 'modo-pintar': ferramenta !== 'vaga' }"
            :style="{ '--colunas': colunas }"
            @dragover.prevent
          >
            <div
              v-for="q in quadros"
              :key="`${q.linha}:${q.coluna}`"
              class="quadro"
              :class="[q.celula?.tipo ?? 'vazio', { selecionada: q.vaga && selecionada === q.vaga.id }]"
              role="button"
              tabindex="0"
              :aria-label="rotuloQuadro(q)"
              :draggable="ferramenta === 'vaga' && !!q.vaga"
              @pointerdown="aoPressionar(q.linha, q.coluna, $event)"
              @pointerenter="aoPassar(q.linha, q.coluna)"
              @keydown.enter.prevent="aoTeclar(q.linha, q.coluna)"
              @dragstart="q.vaga && aoArrastar(q.vaga.id, $event)"
              @drop.prevent="aoSoltar(q.linha, q.coluna, $event)"
            >
              <span v-if="q.vaga" class="vaga">
                <strong>{{ q.vaga.numero }}</strong>
                <IconeVeiculo :tipo="q.vaga.tipo" />
              </span>
              <span v-else-if="q.celula?.tipo === 'entrada'" class="marcacao"><i class="pi pi-sign-in" aria-hidden="true" />Entrada</span>
              <span v-else-if="q.celula?.tipo === 'saida'" class="marcacao"><i class="pi pi-sign-out" aria-hidden="true" />Saída</span>
            </div>
          </div>
        </div>
      </div>

      <div class="rodape">
        <Button label="Limpar mapa" icon="pi pi-trash" severity="danger" text :disabled="!celulas.length" @click="limpar" />
        <span class="espaco" />
        <span v-if="alterado" class="texto-suave">Alterações não salvas</span>
        <Button label="Cancelar" icon="pi pi-times" severity="secondary" outlined @click="cancelar" />
        <Button label="Salvar mapa" icon="pi pi-check" :loading="salvando" :disabled="!alterado" @click="salvar" />
      </div>
    </template>
  </section>
</template>

<style scoped>
.editor {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1rem 1.125rem;
  border: 1px solid var(--vc-borda);
  border-left: 4px solid var(--p-primary-color);
  border-radius: var(--vc-raio);
  background: var(--vc-cartao);
}
.cabecalho {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.25rem 0.75rem;
}
.cabecalho h2 {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 1.05rem;
}
.cabecalho span {
  font-size: 0.875rem;
}
.carregando {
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
.tamanho {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.tamanho label {
  font-size: 0.9rem;
  font-weight: 500;
}
.numero :deep(input) {
  width: 3rem;
  text-align: center;
}
.ferramentas {
  flex-wrap: wrap;
}
.dica {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin: 0;
  font-size: 0.875rem;
}

/* ---------- Lista + grade ---------- */
.area {
  display: grid;
  grid-template-columns: 15rem minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
}
.lista {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 0.875rem;
  border: 1px solid var(--vc-borda);
  border-radius: var(--vc-raio);
  background: var(--vc-cartao);
}
.lista p {
  margin: 0;
  font-size: 0.875rem;
}
.lista-topo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.9rem;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
}
.chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.55rem;
  border: 1px solid var(--vc-borda);
  border-radius: var(--vc-raio-sm);
  background: var(--vc-cartao);
  color: var(--vc-texto);
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: grab;
}
.chip:hover {
  background: var(--vc-hover);
}
.chip.selecionada {
  border-color: var(--p-primary-color);
  background: var(--p-highlight-background);
  color: var(--p-highlight-color);
}

.grade-rolagem {
  overflow: auto;
  padding: 0.5rem;
  border: 1px solid var(--vc-borda);
  border-radius: var(--vc-raio);
  background: var(--vc-cartao);
}
.grade {
  --lado: 4.25rem;
  display: grid;
  grid-template-columns: repeat(var(--colunas), var(--lado));
  grid-auto-rows: var(--lado);
  width: max-content;
  user-select: none;
  touch-action: none; /* arrastar o dedo pinta, em vez de rolar a página */
}
.quadro {
  position: relative;
  display: grid;
  place-items: center;
  border: 1px dashed color-mix(in srgb, var(--vc-borda) 80%, transparent);
  margin: -0.5px;
  cursor: pointer;
}
.quadro:hover {
  background: var(--vc-hover);
}
.quadro:focus-visible {
  outline: 2px solid var(--p-primary-color);
  outline-offset: -2px;
}
.quadro.corredor,
.quadro.entrada,
.quadro.saida {
  background: color-mix(in srgb, var(--vc-texto-suave) 22%, var(--vc-cartao));
  border-color: transparent;
}
.modo-pintar .quadro {
  cursor: crosshair;
}
.vaga {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.15rem;
  width: calc(100% - 6px);
  height: calc(100% - 6px);
  border: 1px solid var(--vc-borda);
  border-left: 4px solid var(--p-primary-color);
  border-radius: var(--vc-raio-sm);
  background: var(--vc-cartao);
  font-size: 0.85rem;
  cursor: grab;
}
.quadro.selecionada .vaga {
  outline: 3px solid var(--p-primary-color);
  outline-offset: 1px;
  background: var(--p-highlight-background);
}
.marcacao {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
  color: var(--p-primary-color);
  font-size: 0.75rem;
  font-weight: 600;
}

.rodape {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}
.espaco {
  flex: 1;
}

@media (max-width: 900px) {
  .area {
    grid-template-columns: 1fr;
  }
  .grade {
    --lado: 3.5rem;
  }
  .vaga {
    font-size: 0.75rem;
  }
}
</style>
