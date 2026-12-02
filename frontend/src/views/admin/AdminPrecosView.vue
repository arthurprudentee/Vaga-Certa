<script setup lang="ts">
import Button from 'primevue/button'
import Card from 'primevue/card'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import Skeleton from 'primevue/skeleton'
import { useToast } from 'primevue/usetoast'
import { onMounted, reactive, ref } from 'vue'
import { mensagemDeErro } from '../../services/api'
import { precosApi } from '../../services/recursos'
import type { TabelaPreco, TipoVeiculo } from '../../types'
import { formatarMoeda } from '../../utils/formatacao'
import { NOMES_TIPO, TIPOS_VEICULO } from '../../utils/rotulos'
import { EXEMPLOS_PERMANENCIA, simularValor } from '../../utils/simulacao-preco'
import IconeVeiculo from '../../components/IconeVeiculo.vue'

type Valores = Omit<TabelaPreco, 'tipo'>

const toast = useToast()
const carregando = ref(true)
const erro = ref('')
/** Valores salvos (para saber se houve alteração) e em edição, por tipo. */
const salvos = reactive({} as Record<TipoVeiculo, Valores>)
const edicao = reactive({} as Record<TipoVeiculo, Valores>)
const salvando = reactive({} as Record<TipoVeiculo, boolean>)
const erros = reactive({} as Record<TipoVeiculo, string>)

async function carregar() {
  try {
    for (const { tipo, ...valores } of await precosApi.listar()) {
      salvos[tipo] = { ...valores }
      edicao[tipo] = { ...valores }
    }
    erro.value = ''
  } catch (e) {
    erro.value = mensagemDeErro(e)
  } finally {
    carregando.value = false
  }
}
onMounted(carregar)

const alterado = (tipo: TipoVeiculo) =>
  JSON.stringify(salvos[tipo]) !== JSON.stringify(edicao[tipo])

function validar(v: Valores): string {
  if ([v.primeiraHora, v.horaAdicional, v.diariaMaxima, v.toleranciaMinutos].some((x) => x == null)) {
    return 'Preencha todos os campos'
  }
  if (v.diariaMaxima < v.primeiraHora) return 'A diária máxima não pode ser menor que a 1ª hora'
  return ''
}

async function salvar(tipo: TipoVeiculo) {
  erros[tipo] = validar(edicao[tipo])
  if (erros[tipo]) return
  salvando[tipo] = true
  try {
    const { tipo: _, ...valores } = await precosApi.atualizar(tipo, edicao[tipo])
    salvos[tipo] = { ...valores }
    edicao[tipo] = { ...valores }
    toast.add({ severity: 'success', summary: 'Preço atualizado', detail: NOMES_TIPO[tipo], life: 3000 })
  } catch (e) {
    erros[tipo] = mensagemDeErro(e)
  } finally {
    salvando[tipo] = false
  }
}

function desfazer(tipo: TipoVeiculo) {
  edicao[tipo] = { ...salvos[tipo] }
  erros[tipo] = ''
}
</script>

<template>
  <div class="tela">
    <p class="regra">
      <i class="pi pi-info-circle" aria-hidden="true" />
      <span>Regra: até a <strong>tolerância</strong> não cobra; depois, <strong>1ª hora</strong> + cada
      <strong>hora adicional</strong> (fração conta como hora inteira), limitado à
      <strong>diária máxima</strong> a cada 24h. Novos valores valem para as próximas saídas.</span>
    </p>
    <Message v-if="erro" severity="error" :closable="false">{{ erro }}</Message>

    <div class="grade">
      <template v-if="carregando">
        <Skeleton v-for="n in 4" :key="n" height="22rem" />
      </template>
      <template v-else>
        <Card v-for="tipo in TIPOS_VEICULO.filter((t) => edicao[t])" :key="tipo" class="cartao">
          <template #title><IconeVeiculo :tipo="tipo" class="icone-tipo" />{{ NOMES_TIPO[tipo] }}</template>
          <template #content>
            <form class="formulario" novalidate @submit.prevent="salvar(tipo)">
              <div class="campo">
                <label :for="`${tipo}-primeira`">1ª hora</label>
                <InputNumber v-model="edicao[tipo].primeiraHora" :input-id="`${tipo}-primeira`" mode="currency" currency="BRL" locale="pt-BR" :min="0" :max="10000" fluid />
              </div>
              <div class="campo">
                <label :for="`${tipo}-adicional`">Hora adicional</label>
                <InputNumber v-model="edicao[tipo].horaAdicional" :input-id="`${tipo}-adicional`" mode="currency" currency="BRL" locale="pt-BR" :min="0" :max="10000" fluid />
              </div>
              <div class="campo">
                <label :for="`${tipo}-diaria`">Diária máxima</label>
                <InputNumber v-model="edicao[tipo].diariaMaxima" :input-id="`${tipo}-diaria`" mode="currency" currency="BRL" locale="pt-BR" :min="0" :max="100000" fluid />
              </div>
              <div class="campo">
                <label :for="`${tipo}-tolerancia`">Tolerância</label>
                <InputNumber v-model="edicao[tipo].toleranciaMinutos" :input-id="`${tipo}-tolerancia`" suffix=" min" :min="0" :max="240" fluid />
              </div>

              <div class="exemplos" aria-label="Exemplos de cobrança com estes valores">
                <span class="texto-suave">Exemplos</span>
                <dl>
                  <template v-for="ex in EXEMPLOS_PERMANENCIA" :key="ex.minutos">
                    <dt>{{ ex.rotulo }}</dt>
                    <dd>{{ validar(edicao[tipo]) ? '—' : formatarMoeda(simularValor(ex.minutos, edicao[tipo])) }}</dd>
                  </template>
                </dl>
              </div>

              <Message v-if="erros[tipo]" severity="error" :closable="false">{{ erros[tipo] }}</Message>

              <div class="acoes">
                <Button v-if="alterado(tipo)" label="Desfazer" severity="secondary" text size="small" @click="desfazer(tipo)" />
                <Button type="submit" label="Salvar" icon="pi pi-check" size="small" :disabled="!alterado(tipo)" :loading="salvando[tipo]" />
              </div>
            </form>
          </template>
        </Card>
      </template>
    </div>
  </div>
</template>

<style scoped>
.tela {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.regra {
  display: flex;
  gap: 0.625rem;
  align-items: flex-start;
  margin: 0;
  padding: 0.75rem 1rem;
  border-radius: var(--vc-raio-sm);
  background: color-mix(in srgb, var(--vc-info) 8%, var(--vc-cartao));
  color: var(--vc-info-texto);
  border: 1px solid color-mix(in srgb, var(--vc-info) 30%, var(--vc-borda));
  line-height: 1.5;
}
.regra i {
  margin-top: 0.2rem;
}
.grade {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
  gap: 1rem;
}
.formulario {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.campo {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
.campo > label {
  font-weight: 500;
  font-size: 0.9rem;
}
.exemplos {
  background: var(--vc-hover);
  border-radius: var(--vc-raio-sm);
  padding: 0.625rem 0.75rem;
  font-size: 0.875rem;
}
.exemplos dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.125rem 0.75rem;
  margin: 0.25rem 0 0;
}
.exemplos dd {
  margin: 0;
  text-align: right;
  font-weight: 600;
}
.acoes {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}
</style>
