import type {
  Cliente,
  RegistroEstacionamento,
  StatusVaga,
  Usuario,
  Vaga,
  Veiculo,
} from './index';

describe('Domain entities', () => {
  it('should represent the main parking domain objects', () => {
    const status: StatusVaga = 'ocupada';

    const usuario: Usuario = {
      id: 'u-001',
      nome: 'João da Silva',
      email: 'joao@vaga-certa.com',
      papel: 'porteiro',
      ativo: true,
      criadoEm: '2026-01-01T00:00:00.000Z',
    };

    const cliente: Cliente = {
      id: 'c-001',
      nome: 'Maria Souza',
      cpf: '52998224725',
      telefone: '11999999999',
      criadoEm: '2026-01-01T00:00:00.000Z',
    };

    const vaga: Vaga = {
      id: 'v-001',
      numero: 'A-01',
      status: 'ocupada',
      tipo: 'carro',
      observacoes: 'Próxima ao portão principal',
    };

    const veiculo: Veiculo = {
      id: 've-001',
      placa: 'ABC1D23',
      modelo: 'Toyota Corolla',
      cor: 'prata',
      tipo: 'carro',
      clienteId: cliente.id,
    };

    const registro: RegistroEstacionamento = {
      id: 'r-001',
      vagaId: vaga.id,
      veiculoId: veiculo.id,
      entrada: '2026-01-01T08:00:00.000Z',
      status: 'em_aberto',
      usuarioEntradaId: usuario.id,
    };

    expect(status).toBe('ocupada');
    expect(usuario.papel).toBe('porteiro');
    expect(veiculo.clienteId).toBe(cliente.id);
    expect(vaga.tipo).toBe(veiculo.tipo);
    expect(registro.status).toBe('em_aberto');
  });
});
