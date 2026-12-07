-- CreateTable
CREATE TABLE "mapa_estacionamento" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "linhas" INTEGER NOT NULL,
    "colunas" INTEGER NOT NULL,
    "celulas" JSONB NOT NULL DEFAULT '[]',
    "atualizado_em" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "mapa_estacionamento_pkey" PRIMARY KEY ("id"),
    -- Só existe um mapa.
    CONSTRAINT "mapa_estacionamento_unico" CHECK ("id" = 1)
);
