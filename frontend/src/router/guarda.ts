import type { RouteLocationNormalized, RouteLocationRaw } from 'vue-router'
import type { PapelUsuario } from '../types'

declare module 'vue-router' {
  interface RouteMeta {
    /** Rota acessível sem login (ex.: /login). */
    publica?: boolean
    /** Papéis que podem acessar. Sem isso, qualquer usuário logado acessa. */
    papeis?: PapelUsuario[]
    /** Título exibido no cabeçalho e na aba do navegador. */
    titulo?: string
  }
}

/**
 * Decide se a navegação pode seguir.
 * Devolve `true` para seguir ou o destino para onde redirecionar.
 * Função pura (sem store/router) para ser fácil de testar.
 */
export function decidirNavegacao(
  destino: Pick<RouteLocationNormalized, 'meta' | 'fullPath' | 'name'>,
  papel: PapelUsuario | null,
): true | RouteLocationRaw {
  const logado = papel !== null

  if (destino.meta.publica) {
    // Já logado tentando abrir o login → vai para o painel.
    return logado && destino.name === 'login' ? { name: 'painel' } : true
  }

  if (!logado) {
    return { name: 'login', query: { voltar: destino.fullPath } }
  }

  const papeis = destino.meta.papeis
  if (papeis && !papeis.includes(papel)) {
    return { name: 'painel' }
  }
  return true
}
