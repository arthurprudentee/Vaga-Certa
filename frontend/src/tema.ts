import { definePreset } from '@primeuix/themes'
import Aura from '@primeuix/themes/aura'

/**
 * Tema do Vaga Certa: visual neutro e sóbrio sobre o Aura.
 * - destaque em azul acinzentado (sem cores vibrantes);
 * - superfícies em cinza neutro (zinc) nos dois modos;
 * - cantos pouco arredondados.
 * O modo escuro é ativado pela classe `tema-escuro` no <html> (ver composables/useTema.ts).
 */

/** Azul sóbrio, do mais claro ao mais escuro (600 ≈ #335c8a). */
const azulSobrio = {
  50: '#f2f6fa',
  100: '#e1e9f2',
  200: '#c6d5e5',
  300: '#9db6d0',
  400: '#6e90b5',
  500: '#4d739c',
  600: '#355c87',
  700: '#2d4d71',
  800: '#29425e',
  900: '#26394f',
  950: '#192434',
}

const cinzaNeutro = {
  0: '#ffffff',
  50: '{zinc.50}',
  100: '{zinc.100}',
  200: '{zinc.200}',
  300: '{zinc.300}',
  400: '{zinc.400}',
  500: '{zinc.500}',
  600: '{zinc.600}',
  700: '{zinc.700}',
  800: '{zinc.800}',
  900: '{zinc.900}',
  950: '{zinc.950}',
}

export const TemaVagaCerta = definePreset(Aura, {
  primitive: {
    borderRadius: { none: '0', xs: '2px', sm: '3px', md: '4px', lg: '4px', xl: '6px' },
  },
  semantic: {
    primary: azulSobrio,
    colorScheme: {
      light: {
        surface: cinzaNeutro,
        primary: {
          color: '{primary.600}',
          contrastColor: '#ffffff',
          hoverColor: '{primary.700}',
          activeColor: '{primary.800}',
        },
        highlight: {
          background: '{primary.50}',
          focusBackground: '{primary.100}',
          color: '{primary.700}',
          focusColor: '{primary.800}',
        },
      },
      dark: {
        surface: cinzaNeutro,
        primary: {
          color: '{primary.300}',
          contrastColor: '{primary.950}',
          hoverColor: '{primary.200}',
          activeColor: '{primary.100}',
        },
        highlight: {
          background: 'rgba(157, 182, 208, 0.14)',
          focusBackground: 'rgba(157, 182, 208, 0.22)',
          color: '{primary.200}',
          focusColor: '{primary.100}',
        },
      },
    },
  },
})
