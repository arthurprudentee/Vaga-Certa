-- AlterTable
ALTER TABLE "registros" ADD COLUMN     "contrato_id" UUID;

-- CreateTable
CREATE TABLE "contratos" (
    "id" UUID NOT NULL,
    "cliente_id" UUID NOT NULL,
    "valor_mensal" DECIMAL(10,2) NOT NULL,
    "carencia_dias" INTEGER NOT NULL DEFAULT 5,
    "inicio" TIMESTAMPTZ NOT NULL,
    "encerrado_em" TIMESTAMPTZ,
    "observacoes" TEXT,
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "contratos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contrato_veiculos" (
    "contrato_id" UUID NOT NULL,
    "veiculo_id" UUID NOT NULL,

    CONSTRAINT "contrato_veiculos_pkey" PRIMARY KEY ("contrato_id","veiculo_id")
);

-- CreateTable
CREATE TABLE "mensalidades" (
    "id" UUID NOT NULL,
    "contrato_id" UUID NOT NULL,
    "meses" INTEGER NOT NULL,
    "valor" DECIMAL(10,2) NOT NULL,
    "periodo_inicio" TIMESTAMPTZ NOT NULL,
    "periodo_fim" TIMESTAMPTZ NOT NULL,
    "forma_pagamento" "FormaPagamento" NOT NULL,
    "caixa_id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "pago_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mensalidades_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "contratos_cliente_ativo_key" ON "contratos"("cliente_id") WHERE (encerrado_em IS NULL);

-- CreateIndex
CREATE INDEX "contrato_veiculos_veiculo_id_idx" ON "contrato_veiculos"("veiculo_id");

-- CreateIndex
CREATE INDEX "mensalidades_contrato_id_idx" ON "mensalidades"("contrato_id");

-- CreateIndex
CREATE INDEX "mensalidades_caixa_id_idx" ON "mensalidades"("caixa_id");

-- CreateIndex
CREATE INDEX "mensalidades_pago_em_idx" ON "mensalidades"("pago_em");

-- CreateIndex
CREATE UNIQUE INDEX "registros_contrato_em_aberto_key" ON "registros"("contrato_id") WHERE (status = 'em_aberto');

-- AddForeignKey
ALTER TABLE "registros" ADD CONSTRAINT "registros_contrato_id_fkey" FOREIGN KEY ("contrato_id") REFERENCES "contratos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contratos" ADD CONSTRAINT "contratos_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contrato_veiculos" ADD CONSTRAINT "contrato_veiculos_contrato_id_fkey" FOREIGN KEY ("contrato_id") REFERENCES "contratos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contrato_veiculos" ADD CONSTRAINT "contrato_veiculos_veiculo_id_fkey" FOREIGN KEY ("veiculo_id") REFERENCES "veiculos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mensalidades" ADD CONSTRAINT "mensalidades_contrato_id_fkey" FOREIGN KEY ("contrato_id") REFERENCES "contratos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mensalidades" ADD CONSTRAINT "mensalidades_caixa_id_fkey" FOREIGN KEY ("caixa_id") REFERENCES "caixas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mensalidades" ADD CONSTRAINT "mensalidades_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Valores coerentes nos contratos e nas mensalidades.
ALTER TABLE "contratos" ADD CONSTRAINT "contratos_valores_validos" CHECK (
    "valor_mensal" > 0 AND "carencia_dias" >= 0
);
ALTER TABLE "mensalidades" ADD CONSTRAINT "mensalidades_valores_validos" CHECK (
    "meses" > 0 AND "valor" >= 0 AND "periodo_fim" > "periodo_inicio"
);
