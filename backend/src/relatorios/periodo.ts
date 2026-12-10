// Auxiliares dos relatórios: validação do período, datas no fuso de quem pediu
// (para agrupar por dia e hora) e faixas de permanência. Funções puras.

import { BadRequestException } from '@nestjs/common';
import type { FaixaPermanencia, TipoVeiculo } from '../domain';

export const TIPOS: TipoVeiculo[] = ['carro', 'moto', 'van', 'caminhao'];

/** Limite do período (evita somar anos de registros de uma vez). */
export const MAXIMO_DIAS_RELATORIO = 366;

export const FUSO_PADRAO = 'America/Sao_Paulo';

const MS_POR_MINUTO = 60_000;
const MS_POR_HORA = 3_600_000;
const MS_POR_DIA = 86_400_000;

/** Lança 400 se `de` for depois de `ate` ou se o período passar do limite. */
export function validarPeriodo(de: Date, ate: Date): void {
  if (de > ate) throw new BadRequestException('de deve ser anterior a ate');
  if (ate.getTime() - de.getTime() > MAXIMO_DIAS_RELATORIO * MS_POR_DIA) {
    throw new BadRequestException(
      `O período do relatório pode ter no máximo ${MAXIMO_DIAS_RELATORIO} dias`,
    );
  }
}

/** Período de mesma duração imediatamente antes de `de` (para comparação). */
export function periodoAnterior(de: Date, ate: Date): { de: Date; ate: Date } {
  const duracao = ate.getTime() - de.getTime();
  return {
    de: new Date(de.getTime() - duracao - 1),
    ate: new Date(de.getTime() - 1),
  };
}

export function fusoValido(fuso: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: fuso });
    return true;
  } catch {
    return false;
  }
}

const formatadores = new Map<string, Intl.DateTimeFormat>();

function formatador(fuso: string): Intl.DateTimeFormat {
  let f = formatadores.get(fuso);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', {
      timeZone: fuso,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    });
    formatadores.set(fuso, f);
  }
  return f;
}

/** Dia ("2026-12-09") e hora (0 a 23) de um instante no fuso informado. */
export function noFuso(
  data: Date,
  fuso: string,
): { dia: string; hora: number } {
  const partes: Record<string, string> = {};
  for (const p of formatador(fuso).formatToParts(data))
    partes[p.type] = p.value;
  return {
    dia: `${partes.year}-${partes.month}-${partes.day}`,
    hora: Number(partes.hour),
  };
}

/** Todos os dias (no fuso) tocados pelo período, em ordem. */
export function diasDoPeriodo(de: Date, ate: Date, fuso: string): string[] {
  const dias = new Set<string>();
  // De hora em hora: funciona mesmo com horário de verão (dias de 23h ou 25h).
  for (let t = de.getTime(); t <= ate.getTime(); t += MS_POR_HORA) {
    dias.add(noFuso(new Date(t), fuso).dia);
  }
  dias.add(noFuso(ate, fuso).dia);
  return [...dias];
}

/** Minutos de permanência, arredondados para cima (igual ao cálculo de cobrança). */
export function minutosEntre(entrada: Date, saida: Date): number {
  return Math.ceil(
    Math.max(0, saida.getTime() - entrada.getTime()) / MS_POR_MINUTO,
  );
}

export const FAIXAS: FaixaPermanencia[] = [
  'ate_tolerancia',
  'ate_1h',
  '1h_3h',
  '3h_6h',
  '6h_12h',
  '12h_24h',
  'mais_24h',
];

/** Saída sem cobrança cai na tolerância; as demais, pelo tempo de permanência. */
export function faixaDaPermanencia(
  minutos: number,
  centavos: number,
): FaixaPermanencia {
  if (centavos === 0) return 'ate_tolerancia';
  if (minutos <= 60) return 'ate_1h';
  if (minutos <= 180) return '1h_3h';
  if (minutos <= 360) return '3h_6h';
  if (minutos <= 720) return '6h_12h';
  if (minutos <= 1440) return '12h_24h';
  return 'mais_24h';
}

/** Arredonda frações (ocupação, participação) para 4 casas. */
export const fracao = (parte: number, total: number): number =>
  total > 0 ? Math.round((parte / total) * 10_000) / 10_000 : 0;
