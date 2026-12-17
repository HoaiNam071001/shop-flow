-- CreateEnum
CREATE TYPE "order_channel" AS ENUM ('dine_in', 'takeaway');

-- CreateEnum
CREATE TYPE "order_status" AS ENUM ('draft', 'confirmed', 'in_progress', 'ready', 'served', 'paid', 'cancelled', 'refunded');

-- CreateEnum
CREATE TYPE "order_item_status" AS ENUM ('pending', 'sent', 'voided');

-- AlterTable
ALTER TABLE "branches" ADD COLUMN     "prices_include_tax" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "tables" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "zone" TEXT,
    "seats" INTEGER,
    "sort" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "tables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_sequences" (
    "branch_id" UUID NOT NULL,
    "day" TEXT NOT NULL,
    "last_value" INTEGER NOT NULL,

    CONSTRAINT "order_sequences_pkey" PRIMARY KEY ("branch_id","day")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "channel" "order_channel" NOT NULL,
    "status" "order_status" NOT NULL DEFAULT 'draft',
    "table_id" UUID,
    "guest_count" INTEGER,
    "note" TEXT,
    "prices_include_tax" BOOLEAN NOT NULL,
    "subtotal" INTEGER NOT NULL DEFAULT 0,
    "tax_total" INTEGER NOT NULL DEFAULT 0,
    "total" INTEGER NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 0,
    "last_batch" INTEGER NOT NULL DEFAULT 0,
    "client_id" UUID,
    "cancel_reason" TEXT,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_items" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "sku" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unit_price" INTEGER NOT NULL,
    "line_total" INTEGER NOT NULL,
    "tax_rate_bps" INTEGER NOT NULL,
    "tax_amount" INTEGER NOT NULL,
    "note" TEXT,
    "status" "order_item_status" NOT NULL DEFAULT 'pending',
    "batch" INTEGER,
    "sort" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_item_modifiers" (
    "id" UUID NOT NULL,
    "order_item_id" UUID NOT NULL,
    "modifier_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "price_delta" INTEGER NOT NULL,
    "sort" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "order_item_modifiers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_tables_organization_id" ON "tables"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tables_branch_id_code" ON "tables"("branch_id", "code");

-- CreateIndex
CREATE INDEX "idx_orders_branch_id_created_at" ON "orders"("branch_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_orders_branch_id_status" ON "orders"("branch_id", "status");

-- CreateIndex
CREATE INDEX "idx_orders_table_id" ON "orders"("table_id");

-- CreateIndex
CREATE INDEX "idx_orders_organization_id" ON "orders"("organization_id");

-- CreateIndex
CREATE INDEX "idx_orders_created_by_id" ON "orders"("created_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_orders_branch_id_code" ON "orders"("branch_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_orders_branch_id_client_id" ON "orders"("branch_id", "client_id");

-- CreateIndex
CREATE INDEX "idx_order_items_order_id" ON "order_items"("order_id");

-- CreateIndex
CREATE INDEX "idx_order_items_variant_id" ON "order_items"("variant_id");

-- CreateIndex
CREATE INDEX "idx_order_item_modifiers_order_item_id" ON "order_item_modifiers"("order_item_id");

-- CreateIndex
CREATE INDEX "idx_order_item_modifiers_modifier_id" ON "order_item_modifiers"("modifier_id");

-- AddForeignKey
ALTER TABLE "tables" ADD CONSTRAINT "tables_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tables" ADD CONSTRAINT "tables_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_sequences" ADD CONSTRAINT "order_sequences_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_table_id_fkey" FOREIGN KEY ("table_id") REFERENCES "tables"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_item_modifiers" ADD CONSTRAINT "order_item_modifiers_order_item_id_fkey" FOREIGN KEY ("order_item_id") REFERENCES "order_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_item_modifiers" ADD CONSTRAINT "order_item_modifiers_modifier_id_fkey" FOREIGN KEY ("modifier_id") REFERENCES "modifiers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Constraints Prisma cannot express (docs/16-pos.md)
-- A table has at most one open order. Not declared in pos.prisma (Prisma has no partial index).
CREATE UNIQUE INDEX "uq_orders_open_table" ON "orders"("table_id")
  WHERE "table_id" IS NOT NULL
    AND "status" IN ('draft', 'confirmed', 'in_progress', 'ready', 'served');
ALTER TABLE "orders" ADD CONSTRAINT "ck_orders_channel_table" CHECK (
  ("channel" = 'dine_in' AND "table_id" IS NOT NULL) OR ("channel" = 'takeaway' AND "table_id" IS NULL)
);
ALTER TABLE "orders" ADD CONSTRAINT "ck_orders_amounts_non_negative" CHECK (
  "subtotal" >= 0 AND "tax_total" >= 0 AND "total" >= 0 AND "version" >= 0 AND "last_batch" >= 0
);
ALTER TABLE "orders" ADD CONSTRAINT "ck_orders_guest_count_positive" CHECK ("guest_count" IS NULL OR "guest_count" >= 1);
ALTER TABLE "order_items" ADD CONSTRAINT "ck_order_items_quantity_positive" CHECK ("quantity" >= 1);
ALTER TABLE "order_items" ADD CONSTRAINT "ck_order_items_amounts_non_negative" CHECK (
  "unit_price" >= 0 AND "line_total" >= 0 AND "tax_amount" >= 0
);
ALTER TABLE "order_items" ADD CONSTRAINT "ck_order_items_tax_rate_bps_range" CHECK ("tax_rate_bps" BETWEEN 0 AND 10000);
ALTER TABLE "order_items" ADD CONSTRAINT "ck_order_items_batch_when_sent" CHECK (
  ("status" = 'pending' AND "batch" IS NULL) OR ("status" <> 'pending' AND "batch" IS NOT NULL)
);
ALTER TABLE "order_item_modifiers" ADD CONSTRAINT "ck_order_item_modifiers_price_delta_non_negative" CHECK ("price_delta" >= 0);
ALTER TABLE "order_sequences" ADD CONSTRAINT "ck_order_sequences_last_value_positive" CHECK ("last_value" >= 1);
ALTER TABLE "tables" ADD CONSTRAINT "ck_tables_seats_positive" CHECK ("seats" IS NULL OR "seats" >= 1);
