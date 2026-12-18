ALTER TABLE "InventoryComputer" ADD COLUMN "clerkUserId" TEXT,
  ADD CONSTRAINT "InventoryComputer_one_owner" CHECK ("usuarioId" IS NULL OR "clerkUserId" IS NULL);
CREATE UNIQUE INDEX "InventoryComputer_clerkUserId_key" ON "InventoryComputer"("clerkUserId");
