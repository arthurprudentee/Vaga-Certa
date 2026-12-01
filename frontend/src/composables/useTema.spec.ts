import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

/** Simula o modo do sistema operacional (claro/escuro) antes de carregar o módulo. */
function simularSistema(escuro: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockReturnValue({ matches: escuro, addEventListener: vi.fn() }),
  )
}

async function carregar() {
  vi.resetModules() // o tema é um estado único do módulo; recarrega a cada teste
  return (await import('./useTema')).useTema()
}

const temaEscuroNaPagina = () => document.documentElement.classList.contains('tema-escuro')

describe('useTema', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.className = ''
  })

  it('sem escolha salva, segue o sistema (escuro)', async () => {
    simularSistema(true)
    const { escuro, preferencia } = await carregar()
    expect(preferencia.value).toBe('sistema')
    expect(escuro.value).toBe(true)
    expect(temaEscuroNaPagina()).toBe(true)
  })

  it('sem escolha salva, segue o sistema (claro)', async () => {
    simularSistema(false)
    const { escuro } = await carregar()
    expect(escuro.value).toBe(false)
    expect(temaEscuroNaPagina()).toBe(false)
  })

  it('alternar troca o tema e salva a escolha', async () => {
    simularSistema(false)
    const { alternar, escuro } = await carregar()
    alternar()
    await nextTick()
    expect(escuro.value).toBe(true)
    expect(temaEscuroNaPagina()).toBe(true)
    expect(localStorage.getItem('vagacerta.tema')).toBe('escuro')
  })

  it('escolha salva vale mais que o sistema', async () => {
    simularSistema(true)
    localStorage.setItem('vagacerta.tema', 'claro')
    const { escuro } = await carregar()
    expect(escuro.value).toBe(false)
    expect(temaEscuroNaPagina()).toBe(false)
  })
})
