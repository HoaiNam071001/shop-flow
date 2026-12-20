-- AlterTable
ALTER TABLE "branches" ADD COLUMN "qr_ordering_enabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "tables" ADD COLUMN "qr_token" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "uq_tables_qr_token" ON "tables"("qr_token");
