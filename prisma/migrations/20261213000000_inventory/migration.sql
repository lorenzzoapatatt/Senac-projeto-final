-- CreateTable
CREATE TABLE "InventoryUser" (
    "id" TEXT NOT NULL,
    "nome" VARCHAR(120) NOT NULL,
    "login" VARCHAR(48) NOT NULL,
    "setor" VARCHAR(80) NOT NULL,
    "permissao" VARCHAR(10) NOT NULL,
    "situacao" VARCHAR(10) NOT NULL,

    CONSTRAINT "InventoryUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InventoryComputer" (
    "id" TEXT NOT NULL,
    "nome" VARCHAR(120) NOT NULL,
    "setor" VARCHAR(80) NOT NULL,
    "descricao" TEXT NOT NULL,
    "perifericos" JSONB NOT NULL DEFAULT '[]',
    "usuarioId" TEXT,

    CONSTRAINT "InventoryComputer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InventoryUser_login_key" ON "InventoryUser"("login");

-- CreateIndex
CREATE UNIQUE INDEX "InventoryComputer_nome_key" ON "InventoryComputer"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "InventoryComputer_usuarioId_key" ON "InventoryComputer"("usuarioId");

-- AddForeignKey
ALTER TABLE "InventoryComputer" ADD CONSTRAINT "InventoryComputer_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "InventoryUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
