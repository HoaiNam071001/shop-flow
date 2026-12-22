-- A52: kitchen stations, their routing rules and branch printers.

-- CreateEnum
CREATE TYPE "printer_connection" AS ENUM ('lan', 'usb', 'bluetooth');

-- CreateTable
CREATE TABLE "printers" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "connection" "printer_connection" NOT NULL,
    "host" VARCHAR(15),
    "port" INTEGER,
    "paper_width" INTEGER NOT NULL,
    "copies" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "printers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kitchen_stations" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "color" VARCHAR(16) NOT NULL,
    "printer_id" UUID,
    "auto_print" BOOLEAN NOT NULL DEFAULT true,
    "show_on_screen" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "sort" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "kitchen_stations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kitchen_station_routes" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "station_id" UUID NOT NULL,
    "product_type_id" UUID,
    "category_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kitchen_station_routes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_printers_organization_id" ON "printers"("organization_id");

-- CreateIndex
CREATE INDEX "idx_printers_branch_id" ON "printers"("branch_id");

-- CreateIndex
CREATE INDEX "idx_kitchen_stations_organization_id" ON "kitchen_stations"("organization_id");

-- CreateIndex
CREATE INDEX "idx_kitchen_stations_branch_id_sort" ON "kitchen_stations"("branch_id", "sort");

-- CreateIndex
CREATE INDEX "idx_kitchen_stations_printer_id" ON "kitchen_stations"("printer_id");

-- CreateIndex
CREATE INDEX "idx_kitchen_station_routes_station_id" ON "kitchen_station_routes"("station_id");

-- CreateIndex
CREATE INDEX "idx_kitchen_station_routes_organization_id" ON "kitchen_station_routes"("organization_id");

-- CreateIndex
CREATE INDEX "idx_kitchen_station_routes_product_type_id" ON "kitchen_station_routes"("product_type_id");

-- CreateIndex
CREATE INDEX "idx_kitchen_station_routes_category_id" ON "kitchen_station_routes"("category_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_kitchen_station_routes_branch_id_product_type_id" ON "kitchen_station_routes"("branch_id", "product_type_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_kitchen_station_routes_branch_id_category_id" ON "kitchen_station_routes"("branch_id", "category_id");

-- AddForeignKey
ALTER TABLE "printers" ADD CONSTRAINT "printers_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "printers" ADD CONSTRAINT "printers_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_stations" ADD CONSTRAINT "kitchen_stations_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_stations" ADD CONSTRAINT "kitchen_stations_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_stations" ADD CONSTRAINT "kitchen_stations_printer_id_fkey" FOREIGN KEY ("printer_id") REFERENCES "printers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_station_routes" ADD CONSTRAINT "kitchen_station_routes_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_station_routes" ADD CONSTRAINT "kitchen_station_routes_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_station_routes" ADD CONSTRAINT "kitchen_station_routes_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "kitchen_stations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_station_routes" ADD CONSTRAINT "kitchen_station_routes_product_type_id_fkey" FOREIGN KEY ("product_type_id") REFERENCES "product_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_station_routes" ADD CONSTRAINT "kitchen_station_routes_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Names are unique in the branch whatever their case.
CREATE UNIQUE INDEX "uq_printers_branch_id_name" ON "printers" ("branch_id", lower("name"));
CREATE UNIQUE INDEX "uq_kitchen_stations_branch_id_name" ON "kitchen_stations" ("branch_id", lower("name"));

-- One default station per branch, and it is never stopped.
CREATE UNIQUE INDEX "uq_kitchen_stations_branch_id_default" ON "kitchen_stations" ("branch_id") WHERE "is_default";
ALTER TABLE "kitchen_stations"
  ADD CONSTRAINT "ck_kitchen_stations_default_active" CHECK (NOT "is_default" OR "is_active");

-- A LAN printer has an address and a port; the others reach the printer through a branch device.
ALTER TABLE "printers"
  ADD CONSTRAINT "ck_printers_lan_address" CHECK (
    ("connection" = 'lan' AND "host" IS NOT NULL AND "port" BETWEEN 1 AND 65535)
    OR ("connection" <> 'lan' AND "host" IS NULL AND "port" IS NULL)
  );
ALTER TABLE "printers" ADD CONSTRAINT "ck_printers_paper_width" CHECK ("paper_width" IN (58, 80));
ALTER TABLE "printers" ADD CONSTRAINT "ck_printers_copies_range" CHECK ("copies" BETWEEN 1 AND 5);

-- A route names exactly one target: a product type or a category.
ALTER TABLE "kitchen_station_routes"
  ADD CONSTRAINT "ck_kitchen_station_routes_one_target" CHECK (num_nonnulls("product_type_id", "category_id") = 1);
