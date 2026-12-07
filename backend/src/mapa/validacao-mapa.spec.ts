import type { CelulaMapa } from '../domain';
import { problemasDoMapa, semVagasExcluidas } from './validacao-mapa';

const V1 = '11111111-1111-4111-8111-111111111111';
const V2 = '22222222-2222-4222-8222-222222222222';
const existentes = new Set([V1, V2]);
const grade = (celulas: CelulaMapa[]) => ({ linhas: 3, colunas: 4, celulas });

describe('problemasDoMapa', () => {
  it('mapa válido: vagas, corredor, entrada e saída', () => {
    expect(
      problemasDoMapa(
        grade([
          { linha: 0, coluna: 0, tipo: 'vaga', vagaId: V1 },
          { linha: 0, coluna: 1, tipo: 'vaga', vagaId: V2 },
          { linha: 1, coluna: 0, tipo: 'corredor' },
          { linha: 1, coluna: 3, tipo: 'entrada' },
          { linha: 2, coluna: 3, tipo: 'saida' },
        ]),
        existentes,
      ),
    ).toEqual([]);
  });

  it('mapa vazio é válido', () => {
    expect(problemasDoMapa(grade([]), existentes)).toEqual([]);
  });

  it('quadro fora da grade', () => {
    const p = problemasDoMapa(
      grade([{ linha: 3, coluna: 0, tipo: 'corredor' }]),
      existentes,
    );
    expect(p).toEqual(['quadro (linha 4, coluna 1) está fora da grade de 3x4']);
  });

  it('dois itens no mesmo quadro', () => {
    const p = problemasDoMapa(
      grade([
        { linha: 0, coluna: 0, tipo: 'corredor' },
        { linha: 0, coluna: 0, tipo: 'entrada' },
      ]),
      existentes,
    );
    expect(p).toEqual(['quadro (linha 1, coluna 1) tem mais de um item']);
  });

  it('vaga sem id, inexistente ou repetida', () => {
    const p = problemasDoMapa(
      grade([
        { linha: 0, coluna: 0, tipo: 'vaga' },
        {
          linha: 0,
          coluna: 1,
          tipo: 'vaga',
          vagaId: '33333333-3333-4333-8333-333333333333',
        },
        { linha: 0, coluna: 2, tipo: 'vaga', vagaId: V1 },
        { linha: 0, coluna: 3, tipo: 'vaga', vagaId: V1 },
      ]),
      existentes,
    );
    expect(p).toHaveLength(3);
    expect(p[0]).toContain('informe a vaga');
    expect(p[1]).toContain('vaga não encontrada');
    expect(p[2]).toContain('mais de uma vez');
  });

  it('corredor com vagaId', () => {
    const p = problemasDoMapa(
      grade([{ linha: 0, coluna: 0, tipo: 'corredor', vagaId: V1 }]),
      existentes,
    );
    expect(p).toEqual(['quadro (linha 1, coluna 1): corredor não leva vagaId']);
  });
});

describe('semVagasExcluidas', () => {
  it('remove só os quadros de vagas que não existem mais', () => {
    const celulas: CelulaMapa[] = [
      { linha: 0, coluna: 0, tipo: 'vaga', vagaId: V1 },
      {
        linha: 0,
        coluna: 1,
        tipo: 'vaga',
        vagaId: '33333333-3333-4333-8333-333333333333',
      },
      { linha: 1, coluna: 0, tipo: 'corredor' },
    ];
    expect(semVagasExcluidas(celulas, existentes)).toEqual([
      celulas[0],
      celulas[2],
    ]);
  });
});
