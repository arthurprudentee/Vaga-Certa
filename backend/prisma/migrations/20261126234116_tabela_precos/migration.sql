-- CreateTable
CREATE TABLE "tabela_precos" (
    "tipo" "TipoVeiculo" NOT NULL,
    "primeira_hora" DECIMAL(10,2) NOT NULL,
    "hora_adicional" DECIMAL(10,2) NOT NULL,
    "diaria_maxima" DECIMAL(10,2) NOT NULL,
    "tolerancia_minutos" INTEGER NOT NULL DEFAULT 15,
    "atualizado_em" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "tabela_precos_pkey" PRIMARY KEY ("tipo")
);
