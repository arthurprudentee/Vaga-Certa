-- CreateEnum
CREATE TYPE "PapelUsuario" AS ENUM ('administrador', 'porteiro');

-- CreateEnum
CREATE TYPE "TipoVeiculo" AS ENUM ('carro', 'moto', 'van', 'caminhao');

-- CreateEnum
CREATE TYPE "StatusVaga" AS ENUM ('livre', 'ocupada', 'manutencao');

-- CreateEnum
CREATE TYPE "StatusRegistro" AS ENUM ('em_aberto', 'finalizado', 'cancelado');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senha_hash" TEXT NOT NULL,
    "papel" "PapelUsuario" NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clientes" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "cpf" CHAR(11) NOT NULL,
    "telefone" TEXT NOT NULL,
    "email" TEXT,
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "veiculos" (
    "id" UUID NOT NULL,
    "placa" VARCHAR(7) NOT NULL,
    "modelo" TEXT,
    "cor" TEXT,
    "tipo" "TipoVeiculo" NOT NULL,
    "cliente_id" UUID NOT NULL,
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "veiculos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vagas" (
    "id" UUID NOT NULL,
    "numero" TEXT NOT NULL,
    "tipo" "TipoVeiculo" NOT NULL,
    "status" "StatusVaga" NOT NULL DEFAULT 'livre',
    "observacoes" TEXT,

    CONSTRAINT "vagas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registros" (
    "id" UUID NOT NULL,
    "vaga_id" UUID NOT NULL,
    "veiculo_id" UUID NOT NULL,
    "entrada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "saida" TIMESTAMPTZ,
    "status" "StatusRegistro" NOT NULL DEFAULT 'em_aberto',
    "valor_cobrado" DECIMAL(10,2),
    "usuario_entrada_id" UUID NOT NULL,
    "usuario_saida_id" UUID,

    CONSTRAINT "registros_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE UNIQUE INDEX "clientes_cpf_key" ON "clientes"("cpf");

-- CreateIndex
CREATE UNIQUE INDEX "veiculos_placa_key" ON "veiculos"("placa");

-- CreateIndex
CREATE INDEX "veiculos_cliente_id_idx" ON "veiculos"("cliente_id");

-- CreateIndex
CREATE UNIQUE INDEX "vagas_numero_key" ON "vagas"("numero");

-- CreateIndex
CREATE INDEX "registros_entrada_idx" ON "registros"("entrada");

-- CreateIndex
CREATE UNIQUE INDEX "registros_vaga_em_aberto_key" ON "registros"("vaga_id") WHERE (status = 'em_aberto');

-- CreateIndex
CREATE UNIQUE INDEX "registros_veiculo_em_aberto_key" ON "registros"("veiculo_id") WHERE (status = 'em_aberto');

-- AddForeignKey
ALTER TABLE "veiculos" ADD CONSTRAINT "veiculos_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros" ADD CONSTRAINT "registros_vaga_id_fkey" FOREIGN KEY ("vaga_id") REFERENCES "vagas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros" ADD CONSTRAINT "registros_veiculo_id_fkey" FOREIGN KEY ("veiculo_id") REFERENCES "veiculos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros" ADD CONSTRAINT "registros_usuario_entrada_id_fkey" FOREIGN KEY ("usuario_entrada_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros" ADD CONSTRAINT "registros_usuario_saida_id_fkey" FOREIGN KEY ("usuario_saida_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
