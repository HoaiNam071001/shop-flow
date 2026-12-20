BEGIN;

ALTER TABLE "branches" ADD COLUMN "floor_plan_version" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "floor_zones" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "width" INTEGER NOT NULL DEFAULT 17,
    "height" INTEGER NOT NULL DEFAULT 11,
    "sort" INTEGER NOT NULL DEFAULT 0,
    "decor" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "floor_zones_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "floor_zones_width_check" CHECK ("width" BETWEEN 1 AND 60),
    CONSTRAINT "floor_zones_height_check" CHECK ("height" BETWEEN 1 AND 60),
    CONSTRAINT "floor_zones_organization_id_fkey" FOREIGN KEY ("organization_id")
      REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "floor_zones_branch_id_fkey" FOREIGN KEY ("branch_id")
      REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "uq_floor_zones_branch_id_name" ON "floor_zones"("branch_id", "name");
CREATE INDEX "idx_floor_zones_organization_id" ON "floor_zones"("organization_id");

ALTER TABLE "tables" ADD COLUMN "zone_id" UUID, ADD COLUMN "layout" JSONB;
CREATE INDEX "idx_tables_zone_id" ON "tables"("zone_id");
ALTER TABLE "tables" ADD CONSTRAINT "tables_zone_id_fkey" FOREIGN KEY ("zone_id")
  REFERENCES "floor_zones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Choose one spelling per case-insensitive name, using the existing table order.
WITH names AS (
    SELECT DISTINCT ON (branch_id, lower(zone)) organization_id, branch_id, zone
    FROM "tables"
    WHERE zone IS NOT NULL
    ORDER BY branch_id, lower(zone), sort, code, id
), ranked AS (
    SELECT *, row_number() OVER (PARTITION BY branch_id ORDER BY lower(zone)) - 1 AS sort,
           replace(gen_random_uuid()::text, '-', '') AS entropy
    FROM names
)
INSERT INTO "floor_zones" (id, organization_id, branch_id, name, sort, updated_at)
SELECT (lpad(to_hex(floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint), 12, '0')
        || '7' || substr(entropy, 14))::uuid,
       organization_id, branch_id, zone, sort, CURRENT_TIMESTAMP
FROM ranked;

UPDATE "tables" AS t
SET zone_id = f.id, zone = f.name
FROM "floor_zones" AS f
WHERE f.branch_id = t.branch_id AND f.organization_id = t.organization_id
  AND lower(f.name) = lower(t.zone);

COMMIT;
