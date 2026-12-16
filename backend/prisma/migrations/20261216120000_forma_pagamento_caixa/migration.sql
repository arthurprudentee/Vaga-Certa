-- CreateEnum
CREATE TYPE "FormaPagamento" AS ENUM ('dinheiro', 'pix', 'debito', 'credito');

-- AlterTable
ALTER TABLE "registros" ADD COLUMN     "caixa_id" UUID,
ADD COLUMN     "forma_pagamento" "FormaPagamento";

-- CreateTable
CREATE TABLE "caixas" (
    "id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "aberto_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fundo_troco" DECIMAL(10,2) NOT NULL,
    "fechado_em" TIMESTAMPTZ,
    "usuario_fechamento_id" UUID,
    "dinheiro_contado" DECIMAL(10,2),
    "observacoes" TEXT,

    CONSTRAINT "caixas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "caixas_aberto_em_idx" ON "caixas"("aberto_em");

-- CreateIndex
CREATE UNIQUE INDEX "caixas_usuario_aberto_key" ON "caixas"("usuario_id") WHERE (fechado_em IS NULL);

-- CreateIndex
CREATE INDEX "registros_caixa_id_idx" ON "registros"("caixa_id");

-- AddForeignKey
ALTER TABLE "registros" ADD CONSTRAINT "registros_caixa_id_fkey" FOREIGN KEY ("caixa_id") REFERENCES "caixas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "caixas" ADD CONSTRAINT "caixas_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "caixas" ADD CONSTRAINT "caixas_usuario_fechamento_id_fkey" FOREIGN KEY ("usuario_fechamento_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Caixa fechado sempre tem a contagem do dinheiro e quem fechou; aberto não tem nenhum dos dois.
ALTER TABLE "caixas" ADD CONSTRAINT "caixas_fechamento_completo" CHECK (
    ("fechado_em" IS NULL AND "dinheiro_contado" IS NULL AND "usuario_fechamento_id" IS NULL)
    OR ("fechado_em" IS NOT NULL AND "dinheiro_contado" IS NOT NULL AND "usuario_fechamento_id" IS NOT NULL)
);
