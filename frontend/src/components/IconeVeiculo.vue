<script setup lang="ts">
import type { TipoVeiculo } from '../types'

/**
 * Ícone de tipo de veículo (vista lateral, traço fino — mesmo estilo dos PrimeIcons).
 * Desenhos próprios: o PrimeIcons não tem moto nem van.
 */
withDefaults(defineProps<{ tipo: TipoVeiculo; tamanho?: string }>(), { tamanho: '1.25em' })
</script>

<template>
  <svg
    class="icone-veiculo"
    :width="tamanho"
    :height="tamanho"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <!-- Carro -->
    <g v-if="tipo === 'carro'">
      <path d="M4.8 16H3.6a.6.6 0 0 1-.6-.6v-3.2c0-.5.3-.9.8-1.1L6 10.2l2-3.3c.3-.6 1-.9 1.6-.9h5.2c.6 0 1.2.3 1.6.8l2.7 3.4 1.6.4c.8.2 1.3.9 1.3 1.7v3c0 .3-.3.6-.6.6h-1.2" />
      <path d="M9.2 16h5.6" />
      <path d="M6 10.2h13.1" />
      <path d="M12 6v4.2" />
      <circle cx="7" cy="16" r="2.2" />
      <circle cx="17" cy="16" r="2.2" />
    </g>

    <!-- Moto -->
    <g v-else-if="tipo === 'moto'">
      <circle cx="5.2" cy="15.8" r="3" />
      <circle cx="18.8" cy="15.8" r="3" />
      <!-- banco e tanque -->
      <path d="M4.4 10.2h4.4l1.4-1.6h3.4c.8 0 1.4.4 1.7 1.1l.4.9" />
      <!-- motor (bloco entre as rodas) -->
      <path d="M8.6 12.4h4.6l-.8 3.4H9.4z" />
      <path d="M5.2 15.8 7.4 10.2" />
      <path d="M12.4 15.8h1.4l2-4.2" />
      <!-- garfo e guidão -->
      <path d="M18.8 15.8 15.6 7.2" />
      <path d="M14 7.2h3.4" />
    </g>

    <!-- Van -->
    <g v-else-if="tipo === 'van'">
      <path d="M4.8 16H3.6a.6.6 0 0 1-.6-.6V7.4C3 6.6 3.6 6 4.4 6h10.4c.5 0 1 .2 1.3.6l4.4 5c.3.3.5.8.5 1.3v2.5c0 .3-.3.6-.6.6h-1.2" />
      <path d="M9.2 16h5.6" />
      <path d="M3 11.4h18" />
      <path d="M15.2 6v5.4" />
      <path d="M9 6v5.4" />
      <circle cx="7" cy="16" r="2.2" />
      <circle cx="17" cy="16" r="2.2" />
    </g>

    <!-- Caminhão -->
    <g v-else>
      <path d="M14.4 15.6V5.6c0-.3-.3-.6-.6-.6H2.6c-.3 0-.6.3-.6.6v9.4c0 .3.3.6.6.6h1.6" />
      <path d="M14.4 8.6h3.7c.4 0 .8.2 1 .5l2.6 3.4c.2.2.3.5.3.8v2.1c0 .3-.3.6-.6.6h-1" />
      <path d="M8.6 16.4h6.6" />
      <path d="M14.4 12.2h7.2" />
      <circle cx="6.4" cy="16.4" r="2.2" />
      <circle cx="17.6" cy="16.4" r="2.2" />
    </g>
  </svg>
</template>

<style scoped>
.icone-veiculo {
  flex-shrink: 0;
  vertical-align: -0.2em;
}
</style>
