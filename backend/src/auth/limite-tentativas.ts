// Limite de tentativas de login: regras puras, sem Nest nem relógio próprio
// (o instante vem de fora, em milissegundos, o que facilita os testes).

const MINUTO = 60_000;

/** Falhas mais antigas que isto deixam de contar. */
export const JANELA_FALHAS_MS = 15 * MINUTO;

/** Senhas erradas para o mesmo email, vindas do mesmo IP. */
export const LIMITE_POR_EMAIL = 5;

/**
 * Senhas erradas vindas do mesmo IP, em qualquer email. Mais folgado porque
 * os computadores de um estacionamento costumam sair pela mesma internet.
 */
export const LIMITE_POR_IP = 30;

/** Quanto dura o bloqueio, sempre o mesmo tempo. */
export const DURACAO_BLOQUEIO_MS = 15 * MINUTO;

/** Espera sugerida quando o limite foi atingido só por tentativas simultâneas. */
const ESPERA_SIMULTANEAS_MS = 5_000;

const INTERVALO_LIMPEZA_MS = MINUTO;

interface Estado {
  /** Instantes das falhas dentro da janela. */
  falhas: number[];
  /** Tentativas cuja senha ainda está sendo conferida. */
  emAndamento: number;
  bloqueadoAte: number;
  ultimaFalha: number;
}

/** Conta as falhas de cada chave (um IP, ou um par email + IP) em memória. */
export class ContadorTentativas {
  private readonly estados = new Map<string, Estado>();
  private ultimaLimpeza = 0;

  constructor(private readonly limite: number) {}

  /** Quanto falta (ms) para a chave poder tentar de novo; 0 = pode agora. */
  espera(chave: string, agora: number): number {
    const estado = this.estados.get(chave);
    if (!estado) return 0;
    if (agora < estado.bloqueadoAte) return estado.bloqueadoAte - agora;

    // As que estão em andamento contam como possíveis falhas: sem isso, várias
    // tentativas simultâneas passariam antes de a primeira falha ser anotada.
    const recentes = this.falhasRecentes(estado, agora).length;
    return recentes + estado.emAndamento >= this.limite
      ? ESPERA_SIMULTANEAS_MS
      : 0;
  }

  /** Chame antes de conferir a senha; depois, sempre chame `terminar`. */
  iniciar(chave: string, agora: number): void {
    this.limpar(agora);
    let estado = this.estados.get(chave);
    if (!estado) {
      estado = {
        falhas: [],
        emAndamento: 0,
        bloqueadoAte: 0,
        ultimaFalha: 0,
      };
      this.estados.set(chave, estado);
    }
    estado.emAndamento++;
  }

  terminar(chave: string, falhou: boolean, agora: number): void {
    const estado = this.estados.get(chave);
    if (!estado) return;
    estado.emAndamento--;
    if (!falhou) return;

    estado.ultimaFalha = agora;
    estado.falhas = [...this.falhasRecentes(estado, agora), agora];

    if (estado.falhas.length >= this.limite) {
      estado.bloqueadoAte = agora + DURACAO_BLOQUEIO_MS;
      estado.falhas = []; // passado o bloqueio, a contagem recomeça
    }
  }

  /** Zera o histórico da chave (login certo). */
  esquecer(chave: string): void {
    const estado = this.estados.get(chave);
    if (!estado) return;
    if (estado.emAndamento === 0) {
      this.estados.delete(chave);
      return;
    }
    estado.falhas = [];
    estado.bloqueadoAte = 0;
  }

  get tamanho(): number {
    return this.estados.size;
  }

  private falhasRecentes(estado: Estado, agora: number): number[] {
    return estado.falhas.filter((falha) => agora - falha < JANELA_FALHAS_MS);
  }

  /** Descarta o que não importa mais, para a memória não crescer sem fim. */
  private limpar(agora: number): void {
    if (agora - this.ultimaLimpeza < INTERVALO_LIMPEZA_MS) return;
    this.ultimaLimpeza = agora;
    for (const [chave, estado] of this.estados) {
      if (
        estado.emAndamento === 0 &&
        agora >= estado.bloqueadoAte &&
        agora - estado.ultimaFalha >= JANELA_FALHAS_MS
      ) {
        this.estados.delete(chave);
      }
    }
  }
}

/** Ex.: 61 s → "2 minutos" (arredonda para cima, para ninguém voltar cedo). */
export function textoEspera(ms: number): string {
  if (ms < MINUTO) return 'alguns segundos';
  const minutos = Math.ceil(ms / MINUTO);
  if (minutos === 1) return '1 minuto';
  if (minutos <= 90) return `${minutos} minutos`;
  return `${Math.ceil(minutos / 60)} horas`;
}
