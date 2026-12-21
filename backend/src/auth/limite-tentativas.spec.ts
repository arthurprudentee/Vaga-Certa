import {
  ContadorTentativas,
  DURACAO_BLOQUEIO_MS,
  JANELA_FALHAS_MS,
  textoEspera,
} from './limite-tentativas';

const AGORA = 1_800_000_000_000;

describe('ContadorTentativas', () => {
  let contador: ContadorTentativas;

  function falhar(vezes: number, agora = AGORA, chave = 'a') {
    for (let i = 0; i < vezes; i++) {
      contador.iniciar(chave, agora);
      contador.terminar(chave, true, agora);
    }
  }

  beforeEach(() => {
    contador = new ContadorTentativas(3);
  });

  it('libera enquanto não chega ao limite', () => {
    falhar(2);
    expect(contador.espera('a', AGORA)).toBe(0);
  });

  it('bloqueia ao chegar ao limite e libera quando o tempo passa', () => {
    falhar(3);
    const duracao = DURACAO_BLOQUEIO_MS;
    expect(contador.espera('a', AGORA)).toBe(duracao);
    expect(contador.espera('a', AGORA + duracao - 1)).toBe(1);
    expect(contador.espera('a', AGORA + duracao)).toBe(0);
  });

  it('uma chave não afeta a outra', () => {
    falhar(3);
    expect(contador.espera('b', AGORA)).toBe(0);
  });

  it('falhas antigas deixam de contar', () => {
    falhar(2);
    falhar(1, AGORA + JANELA_FALHAS_MS);
    expect(contador.espera('a', AGORA + JANELA_FALHAS_MS)).toBe(0);
  });

  it('tentativas simultâneas não passam do limite', () => {
    for (let i = 0; i < 3; i++) contador.iniciar('a', AGORA);
    expect(contador.espera('a', AGORA)).toBeGreaterThan(0);
    // Uma delas deu certo: abre espaço de novo.
    contador.terminar('a', false, AGORA);
    expect(contador.espera('a', AGORA)).toBe(0);
  });

  it('esquecer zera as falhas', () => {
    falhar(2);
    contador.esquecer('a');
    falhar(2);
    expect(contador.espera('a', AGORA)).toBe(0);
  });

  it('descarta chaves antigas da memória', () => {
    falhar(1, AGORA, 'a');
    falhar(1, AGORA, 'b');
    falhar(1, AGORA + JANELA_FALHAS_MS, 'c');
    expect(contador.tamanho).toBe(1);
  });
});

describe('textoEspera', () => {
  it.each([
    [5_000, 'alguns segundos'],
    [60_000, '1 minuto'],
    [61_000, '2 minutos'],
    [15 * 60_000, '15 minutos'],
    [2 * 60 * 60_000, '2 horas'],
  ])('%d ms → %s', (ms, texto) => {
    expect(textoEspera(ms)).toBe(texto);
  });
});
