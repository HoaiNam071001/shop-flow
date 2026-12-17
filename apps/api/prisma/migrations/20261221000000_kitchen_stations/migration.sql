
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "order_item_status" ADD VALUE 'preparing';
ALTER TYPE "order_item_status" ADD VALUE 'ready';
ALTER TYPE "order_item_status" ADD VALUE 'served';

-- AlterTable
ALTER TABLE "order_items" ADD COLUMN     "ready_at" TIMESTAMPTZ(6),
ADD COLUMN     "sent_at" TIMESTAMPTZ(6),
ADD COLUMN     "station_id" UUID;

-- CreateTable
CREATE TABLE "kitchen_stations" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "sort" INTEGER NOT NULL DEFAULT 0,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "kitchen_stations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "station_categories" (
    "station_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,

    CONSTRAINT "station_categories_pkey" PRIMARY KEY ("station_id","category_id")
);

-- CreateIndex
CREATE INDEX "idx_kitchen_stations_branch_id" ON "kitchen_stations"("branch_id");

-- CreateIndex
CREATE INDEX "idx_kitchen_stations_organization_id" ON "kitchen_stations"("organization_id");

-- CreateIndex
CREATE INDEX "idx_station_categories_category_id" ON "station_categories"("category_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_station_categories_branch_id_category_id" ON "station_categories"("branch_id", "category_id");

-- CreateIndex
CREATE INDEX "idx_order_items_station_id_status" ON "order_items"("station_id", "status");

-- AddForeignKey
ALTER TABLE "kitchen_stations" ADD CONSTRAINT "kitchen_stations_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_stations" ADD CONSTRAINT "kitchen_stations_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "station_categories" ADD CONSTRAINT "station_categories_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "kitchen_stations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "station_categories" ADD CONSTRAINT "station_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "kitchen_stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Hand-written (docs/17-kitchen.md).
CREATE UNIQUE INDEX "uq_kitchen_stations_default" ON "kitchen_stations"("branch_id") WHERE "is_default";

-- Lines sent before this migration: their send time is their last update.
UPDATE "order_items" SET "sent_at" = "updated_at" WHERE "status" <> 'pending' AND "sent_at" IS NULL;

-- New enum values cannot be used as literals in the migration that adds them: compare as text.
ALTER TABLE "order_items" ADD CONSTRAINT "ck_order_items_sent_at" CHECK (
  ("status"::text = 'pending' AND "sent_at" IS NULL)
  OR "status"::text = 'voided'
  OR ("status"::text NOT IN ('pending', 'voided') AND "sent_at" IS NOT NULL)
);
ALTER TABLE "order_items" ADD CONSTRAINT "ck_order_items_ready_at" CHECK (
  "status"::text NOT IN ('ready', 'served') OR "ready_at" IS NOT NULL
);
