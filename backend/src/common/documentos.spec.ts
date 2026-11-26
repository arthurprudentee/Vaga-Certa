import {
  apenasDigitos,
  cpfValido,
  normalizarPlaca,
  placaValida,
} from './documentos';

describe('documentos', () => {
  it('apenasDigitos remove a máscara', () => {
    expect(apenasDigitos('529.982.247-25')).toBe('52998224725');
  });

  describe('cpfValido', () => {
    it.each(['52998224725', '529.982.247-25', '11144477735'])(
      'aceita %s',
      (cpf) => expect(cpfValido(cpf)).toBe(true),
    );

    it.each([
      ['dígito verificador errado', '52998224724'],
      ['curto', '5299822472'],
      ['longo', '529982247251'],
      ['sequência repetida', '11111111111'],
      ['vazio', ''],
      ['letras', 'abcdefghijk'],
    ])('rejeita: %s', (_, cpf) => expect(cpfValido(cpf)).toBe(false));
  });

  describe('placa', () => {
    it('normaliza minúsculas, hífen e espaços', () => {
      expect(normalizarPlaca(' abc-1d23 ')).toBe('ABC1D23');
    });

    it.each(['ABC1234', 'ABC1D23'])('aceita %s', (placa) =>
      expect(placaValida(placa)).toBe(true),
    );

    it.each(['AB1234', 'ABCD123', 'ABC12345', '1BC1234', 'ABC1D2E', 'abc1234'])(
      'rejeita %s',
      (placa) => expect(placaValida(placa)).toBe(false),
    );
  });
});
