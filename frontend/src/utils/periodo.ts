/**
 * Dias escolhidos no calendário → intervalo ISO do início do primeiro dia ao fim do último,
 * no fuso do navegador. `fim` ausente (escolha em andamento) = só o dia de `inicio`.
 */
export function intervaloDosDias(
  inicio: Date | null | undefined,
  fim?: Date | null,
): { de?: string; ate?: string } {
  if (!inicio) return {}
  const de = new Date(inicio)
  de.setHours(0, 0, 0, 0)
  const ate = new Date(fim ?? inicio)
  ate.setHours(23, 59, 59, 999)
  return { de: de.toISOString(), ate: ate.toISOString() }
}
