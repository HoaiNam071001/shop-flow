
-- AlterEnum
ALTER TYPE "order_status" ADD VALUE 'merged';

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "merged_into_id" UUID,
ADD COLUMN     "split_from_id" UUID;

-- CreateIndex
CREATE INDEX "idx_orders_merged_into_id" ON "orders"("merged_into_id");

-- CreateIndex
CREATE INDEX "idx_orders_split_from_id" ON "orders"("split_from_id");

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_merged_into_id_fkey" FOREIGN KEY ("merged_into_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_split_from_id_fkey" FOREIGN KEY ("split_from_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Hand-written (docs/16-pos.md).
-- A split bill sits at its parent's table: only the main order is one-per-table.
DROP INDEX "uq_orders_open_table";
CREATE UNIQUE INDEX "uq_orders_open_table" ON "orders"("table_id")
  WHERE "table_id" IS NOT NULL
    AND "split_from_id" IS NULL
    AND "status" IN ('draft', 'confirmed', 'in_progress', 'ready', 'served');
-- Compared as text: a new enum value cannot be used as a literal in the migration that adds it.
ALTER TABLE "orders" ADD CONSTRAINT "ck_orders_merged_into" CHECK (
  ("status"::text = 'merged') = ("merged_into_id" IS NOT NULL)
);
ALTER TABLE "orders" ADD CONSTRAINT "ck_orders_not_self_linked" CHECK (
  "merged_into_id" IS DISTINCT FROM "id" AND "split_from_id" IS DISTINCT FROM "id"
);
