// Dados de demonstração: porteiros, clientes, veículos e 30 dias de entradas/saídas.
// Rode com `npm run prisma:seed-demo` (depois do `npm run prisma:seed`).
// Não altera o que já existe; se os dados de demonstração já estiverem no banco, não faz nada.
// Os valores são sorteados com semente fixa, então rodar em bancos diferentes dá o mesmo resultado.

import 'dotenv/config';
import { hash } from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  PrismaClient,
  TipoVeiculo,
  StatusRegistro,
  FormaPagamento,
} from '../src/generated/prisma/client';
import { calcularValor, paraCentavos } from '../src/registros/calculo-preco';

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env['DATABASE_URL'] ?? '',
  }),
});

const SENHA_PORTEIROS = 'porteiro123';
const DIAS_DE_HISTORICO = 30;
const MINUTO = 60_000;
const HORA = 60 * MINUTO;

// ---------- Sorteio com semente fixa ----------

let semente = 20261208;
function aleatorio(): number {
  // mulberry32
  semente = (semente + 0x6d2b79f5) | 0;
  let t = semente;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const inteiro = (min: number, max: number): number =>
  min + Math.floor(aleatorio() * (max - min + 1));
const escolher = <T>(lista: readonly T[]): T =>
  lista[inteiro(0, lista.length - 1)];

// ---------- Dados fictícios ----------

function gerarCpf(): string {
  const base = Array.from({ length: 9 }, () => inteiro(0, 9));
  const digito = (numeros: number[]): number => {
    const soma = numeros.reduce(
      (s, n, i) => s + n * (numeros.length + 1 - i),
      0,
    );
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  const d1 = digito(base);
  const d2 = digito([...base, d1]);
  return [...base, d1, d2].join('');
}

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function gerarPlaca(): string {
  // Padrão Mercosul: LLLNLNN
  const l = (): string => LETRAS[inteiro(0, 25)];
  const n = (): number => inteiro(0, 9);
  return `${l()}${l()}${l()}${n()}${l()}${n()}${n()}`;
}

const CLIENTES = [
  'Ana Souza',
  'Bruno Oliveira',
  'Carla Mendes',
  'Diego Ferreira',
  'Eduarda Lima',
  'Felipe Rocha',
  'Gabriela Martins',
  'Henrique Alves',
  'Isabela Costa',
  'João Pereira',
  'Larissa Gomes',
  'Marcos Ribeiro',
] as const;

const MODELOS: Record<'carro' | 'moto' | 'van', readonly string[]> = {
  carro: [
    'Fiat Argo',
    'VW Gol',
    'Chevrolet Onix',
    'Hyundai HB20',
    'Toyota Corolla',
    'Renault Kwid',
    'Jeep Renegade',
  ],
  moto: ['Honda CG 160', 'Yamaha Fazer 250', 'Honda Biz 125', 'Yamaha NMax'],
  van: ['Fiat Ducato', 'Renault Master', 'Mercedes Sprinter'],
};
const CORES = [
  'branco',
  'preto',
  'prata',
  'cinza',
  'vermelho',
  'azul',
] as const;

// ---------- Etapas ----------

async function criarPorteiros(): Promise<string[]> {
  const senhaHash = await hash(SENHA_PORTEIROS, 10);
  const porteiros = [
    { nome: 'Paulo Santos', email: 'paulo@vagacerta.local' },
    { nome: 'Renata Dias', email: 'renata@vagacerta.local' },
  ];
  const ids: string[] = [];
  for (const p of porteiros) {
    const u = await prisma.usuario.create({
      data: { ...p, senhaHash, papel: 'porteiro' },
    });
    ids.push(u.id);
  }
  return ids;
}

interface VeiculoDemo {
  id: string;
  tipo: TipoVeiculo;
}

async function criarClientesEVeiculos(): Promise<VeiculoDemo[]> {
  const cpfsUsados = new Set(
    (await prisma.cliente.findMany({ select: { cpf: true } })).map(
      (c) => c.cpf,
    ),
  );
  const placasUsadas = new Set(
    (await prisma.veiculo.findMany({ select: { placa: true } })).map(
      (v) => v.placa,
    ),
  );

  const veiculos: VeiculoDemo[] = [];
  for (const [i, nome] of CLIENTES.entries()) {
    let cpf = gerarCpf();
    while (cpfsUsados.has(cpf)) cpf = gerarCpf();
    cpfsUsados.add(cpf);

    const primeiroNome = nome
      .split(' ')[0]
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '');
    const cliente = await prisma.cliente.create({
      data: {
        nome,
        cpf,
        telefone: `119${String(inteiro(10_000_000, 99_999_999))}`,
        email: i % 3 === 2 ? null : `${primeiroNome}@exemplo.com`,
      },
    });

    // 1 veículo para a maioria; alguns clientes têm 2 ou 3.
    const quantidade = i % 4 === 0 ? 2 : i === 5 ? 3 : 1;
    for (let k = 0; k < quantidade; k++) {
      const sorteio = aleatorio();
      const tipo: 'carro' | 'moto' | 'van' =
        sorteio < 0.65 ? 'carro' : sorteio < 0.9 ? 'moto' : 'van';
      let placa = gerarPlaca();
      while (placasUsadas.has(placa)) placa = gerarPlaca();
      placasUsadas.add(placa);

      const v = await prisma.veiculo.create({
        data: {
          placa,
          tipo,
          modelo: escolher(MODELOS[tipo]),
          cor: escolher(CORES),
          clienteId: cliente.id,
        },
      });
      veiculos.push({ id: v.id, tipo });
    }
  }
  return veiculos;
}

async function criarRegistros(
  veiculos: VeiculoDemo[],
  usuarios: string[],
): Promise<{ finalizados: number; cancelados: number; emAberto: number }> {
  // Só usa vagas livres e sem nenhum registro — não mexe nas que você já usou.
  const vagas = await prisma.vaga.findMany({
    where: { status: 'livre', registros: { none: {} } },
    orderBy: { numero: 'asc' },
  });

  const precos = new Map(
    (await prisma.tabelaPreco.findMany()).map((p) => [
      p.tipo,
      {
        primeiraHora: paraCentavos(p.primeiraHora),
        horaAdicional: paraCentavos(p.horaAdicional),
        diariaMaxima: paraCentavos(p.diariaMaxima),
        toleranciaMinutos: p.toleranciaMinutos,
      },
    ]),
  );

  const agora = Date.now();
  const livreEm = new Map<string, number>(); // vaga ou veículo -> quando fica livre

  type Novo = {
    vagaId: string;
    veiculoId: string;
    entrada: Date;
    saida: Date | null;
    status: StatusRegistro;
    valorCobrado: string | null;
    usuarioEntradaId: string;
    usuarioSaidaId: string | null;
    formaPagamento: FormaPagamento | null;
  };
  const novos: Novo[] = [];

  // Chegadas ao longo dos dias, entre 7h e 21h, em ordem cronológica.
  const inicio = new Date(agora - DIAS_DE_HISTORICO * 24 * HORA);
  inicio.setHours(0, 0, 0, 0);
  const chegadas: number[] = [];
  for (let d = 0; d <= DIAS_DE_HISTORICO; d++) {
    const dia = inicio.getTime() + d * 24 * HORA;
    const fimDeSemana = [0, 6].includes(new Date(dia).getDay());
    const qtd = fimDeSemana ? inteiro(1, 4) : inteiro(4, 9);
    for (let k = 0; k < qtd; k++) {
      const t = dia + inteiro(7 * 60, 21 * 60) * MINUTO;
      if (t < agora - 30 * MINUTO) chegadas.push(t);
    }
  }
  chegadas.sort((a, b) => a - b);

  for (const entrada of chegadas) {
    const veiculo = escolher(veiculos);
    if ((livreEm.get(veiculo.id) ?? 0) > entrada) continue;
    const vaga = vagas.find(
      (v) => v.tipo === veiculo.tipo && (livreEm.get(v.id) ?? 0) <= entrada,
    );
    if (!vaga) continue;

    // Permanência: maioria curta; às vezes passa da tolerância por pouco ou do dia.
    const s = aleatorio();
    const minutos =
      s < 0.08
        ? inteiro(3, 14)
        : s < 0.75
          ? inteiro(30, 4 * 60)
          : s < 0.95
            ? inteiro(4 * 60, 10 * 60)
            : inteiro(24 * 60, 30 * 60);
    let saida: number | null = entrada + minutos * MINUTO;

    let status: StatusRegistro = 'finalizado';
    if (saida > agora) {
      status = 'em_aberto';
      saida = null;
    } else if (aleatorio() < 0.04) {
      status = 'cancelado';
    }

    const preco = precos.get(veiculo.tipo);
    const valor =
      status === 'finalizado' && preco && saida
        ? (
            calcularValor(new Date(entrada), new Date(saida), preco).centavos /
            100
          ).toFixed(2)
        : null;

    novos.push({
      vagaId: vaga.id,
      veiculoId: veiculo.id,
      entrada: new Date(entrada),
      saida: saida ? new Date(saida) : null,
      status,
      valorCobrado: valor,
      usuarioEntradaId: escolher(usuarios),
      usuarioSaidaId: status === 'em_aberto' ? null : escolher(usuarios),
      formaPagamento:
        valor && Number(valor) > 0
          ? escolher(['dinheiro', 'pix', 'pix', 'debito', 'credito'] as const)
          : null,
    });
    const ocupadoAte = saida ?? Number.MAX_SAFE_INTEGER;
    livreEm.set(vaga.id, ocupadoAte);
    livreEm.set(veiculo.id, ocupadoAte);
  }

  // Deixa alguns carros/motos estacionados agora, se ainda não houver.
  const abertos = novos.filter((r) => r.status === 'em_aberto').length;
  for (let k = abertos; k < 4; k++) {
    const entrada = agora - inteiro(20, 5 * 60) * MINUTO;
    const veiculo =
      veiculos.find(
        (v) => (livreEm.get(v.id) ?? 0) <= entrada && aleatorio() < 0.5,
      ) ?? veiculos.find((v) => (livreEm.get(v.id) ?? 0) <= entrada);
    if (!veiculo) break;
    const vaga = vagas.find(
      (v) => v.tipo === veiculo.tipo && (livreEm.get(v.id) ?? 0) <= entrada,
    );
    if (!vaga) continue;
    novos.push({
      vagaId: vaga.id,
      veiculoId: veiculo.id,
      entrada: new Date(entrada),
      saida: null,
      status: 'em_aberto',
      valorCobrado: null,
      usuarioEntradaId: escolher(usuarios),
      usuarioSaidaId: null,
      formaPagamento: null,
    });
    livreEm.set(vaga.id, Number.MAX_SAFE_INTEGER);
    livreEm.set(veiculo.id, Number.MAX_SAFE_INTEGER);
  }

  const vagasOcupadas = novos
    .filter((r) => r.status === 'em_aberto')
    .map((r) => r.vagaId);
  await prisma.$transaction([
    prisma.registro.createMany({ data: novos }),
    prisma.vaga.updateMany({
      where: { id: { in: vagasOcupadas } },
      data: { status: 'ocupada' },
    }),
  ]);

  return {
    finalizados: novos.filter((r) => r.status === 'finalizado').length,
    cancelados: novos.filter((r) => r.status === 'cancelado').length,
    emAberto: vagasOcupadas.length,
  };
}

async function main(): Promise<void> {
  const jaExiste = await prisma.usuario.findUnique({
    where: { email: 'paulo@vagacerta.local' },
  });
  if (jaExiste) {
    console.log('Os dados de demonstração já estão no banco. Nada foi feito.');
    return;
  }

  const admin = await prisma.usuario.findFirst({
    where: { papel: 'administrador' },
  });
  if (!admin)
    throw new Error('Rode antes `npm run prisma:seed` (cria o administrador).');

  const porteiros = await criarPorteiros();
  const veiculos = await criarClientesEVeiculos();
  const r = await criarRegistros(veiculos, [
    admin.id,
    ...porteiros,
    ...porteiros,
  ]);

  console.log('Dados de demonstração inseridos:');
  console.log(`  porteiros: ${porteiros.length} (senha: ${SENHA_PORTEIROS})`);
  console.log(`  clientes:  ${CLIENTES.length}`);
  console.log(`  veículos:  ${veiculos.length}`);
  console.log(
    `  registros: ${r.finalizados} finalizados, ${r.cancelados} cancelados, ${r.emAberto} em aberto`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
