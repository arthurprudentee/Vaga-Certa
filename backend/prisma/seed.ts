// Popula o banco com dados iniciais para desenvolvimento.
// Rode com `npm run prisma:seed`. Pode ser executado várias vezes (usa upsert).

import 'dotenv/config';
import { hash } from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, TipoVeiculo } from '../src/generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env['DATABASE_URL'] ?? '',
  }),
});

async function seedAdmin(): Promise<void> {
  const email = process.env['SEED_ADMIN_EMAIL']?.trim().toLowerCase();
  const senha = process.env['SEED_ADMIN_SENHA'];
  if (!email || !senha) {
    throw new Error('Defina SEED_ADMIN_EMAIL e SEED_ADMIN_SENHA no .env');
  }

  await prisma.usuario.upsert({
    where: { email },
    update: {},
    create: {
      nome: 'Administrador',
      email,
      senhaHash: await hash(senha, 10),
      papel: 'administrador',
    },
  });
}

async function seedVagas(): Promise<void> {
  const vagas: { numero: string; tipo: TipoVeiculo }[] = [
    ...Array.from({ length: 10 }, (_, i) => ({
      numero: `A-${String(i + 1).padStart(2, '0')}`,
      tipo: TipoVeiculo.carro,
    })),
    ...Array.from({ length: 5 }, (_, i) => ({
      numero: `M-${String(i + 1).padStart(2, '0')}`,
      tipo: TipoVeiculo.moto,
    })),
  ];

  for (const vaga of vagas) {
    await prisma.vaga.upsert({
      where: { numero: vaga.numero },
      update: {},
      create: vaga,
    });
  }
}

async function seedClienteExemplo(): Promise<void> {
  const cliente = await prisma.cliente.upsert({
    where: { cpf: '52998224725' }, // CPF fictício, válido apenas para testes
    update: {},
    create: {
      nome: 'Cliente Exemplo',
      cpf: '52998224725',
      telefone: '11999999999',
      email: 'cliente@exemplo.com',
    },
  });

  await prisma.veiculo.upsert({
    where: { placa: 'ABC1D23' },
    update: {},
    create: {
      placa: 'ABC1D23',
      modelo: 'Toyota Corolla',
      cor: 'prata',
      tipo: TipoVeiculo.carro,
      clienteId: cliente.id,
    },
  });
}

async function main(): Promise<void> {
  await seedAdmin();
  await seedVagas();
  await seedClienteExemplo();
  console.log('Seed concluído.');
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
