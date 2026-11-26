// Regra de cobrança (aprovada na Etapa 3):
//
// 1. Tolerância: permanência até `toleranciaMinutos` não é cobrada.
// 2. Primeira hora (ou fração) com valor fixo; cada hora adicional (ou fração) soma `horaAdicional`.
// 3. Diária máxima: o valor de cada período de 24h nunca passa de `diariaMaxima`.
// 4. Acima de 24h o cálculo recomeça: cada 24h completas custa uma diária máxima,
//    e o tempo restante é cobrado de novo a partir da primeira hora (sem nova tolerância).
//
// Todos os valores em CENTAVOS (inteiros), para não haver erro de arredondamento.

export interface PrecoEmCentavos {
  primeiraHora: number;
  horaAdicional: number;
  diariaMaxima: number;
  toleranciaMinutos: number;
}

export interface ResultadoCalculo {
  /** Tempo de permanência, arredondado para cima em minutos. */
  minutos: number;
  /** Valor a cobrar, em centavos. */
  centavos: number;
}

const MINUTOS_POR_DIA = 24 * 60;

/** Valor de um período de até 24h (sem tolerância). */
function valorDoPeriodo(minutos: number, preco: PrecoEmCentavos): number {
  if (minutos <= 0) return 0;
  const horas = Math.ceil(minutos / 60);
  const valor = preco.primeiraHora + (horas - 1) * preco.horaAdicional;
  return Math.min(valor, preco.diariaMaxima);
}

export function calcularValor(
  entrada: Date,
  saida: Date,
  preco: PrecoEmCentavos,
): ResultadoCalculo {
  const milissegundos = Math.max(0, saida.getTime() - entrada.getTime());
  const minutos = Math.ceil(milissegundos / 60_000);

  if (minutos <= preco.toleranciaMinutos) return { minutos, centavos: 0 };

  const diasCompletos = Math.floor(minutos / MINUTOS_POR_DIA);
  const restante = minutos % MINUTOS_POR_DIA;
  const centavos =
    diasCompletos * preco.diariaMaxima + valorDoPeriodo(restante, preco);

  return { minutos, centavos };
}

/** Converte um valor decimal (ex.: Decimal do Prisma "10.50") para centavos. */
export function paraCentavos(valor: { toString(): string } | number): number {
  return Math.round(Number(valor.toString()) * 100);
}

/** Converte centavos para reais (número com 2 casas). */
export function paraReais(centavos: number): number {
  return centavos / 100;
}
