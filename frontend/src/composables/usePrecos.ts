import { ref } from 'vue'
import { precosApi } from '../services/recursos'
import type { RegistroDetalhado, TabelaPreco, TipoVeiculo } from '../types'
import { valorAteAgora } from '../utils/simulacao-preco'

/**
 * Tabela de preços para estimar, ao vivo, quanto cada veículo estacionado já deve.
 * Se a tabela não carregar, `valorDe` devolve `null` e a tela só não mostra o valor.
 */
export function usePrecos() {
  const precos = ref(new Map<TipoVeiculo, TabelaPreco>())

  async function carregarPrecos() {
    try {
      precos.value = new Map((await precosApi.listar()).map((p) => [p.tipo, p]))
    } catch {
      // Mantém a última tabela carregada.
    }
  }

  /** Mensalista (entrou ligado a um contrato) aparece como isento. */
  function valorDe(registro: RegistroDetalhado, agora: number): number | null {
    if (registro.contratoId) return 0
    const preco = precos.value.get(registro.veiculo.tipo)
    return preco ? valorAteAgora(registro.entrada, agora, preco) : null
  }

  return { carregarPrecos, valorDe }
}
