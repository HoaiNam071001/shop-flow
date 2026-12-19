-- A50 Chi nhánh: address, business-day cutoff and weekly opening hours of a branch.
-- Additive only: the new NOT NULL column has a default, so existing rows stay valid.
ALTER TABLE "branches" ADD COLUMN     "address" VARCHAR(200),
ADD COLUMN     "business_day_cutoff" VARCHAR(5) NOT NULL DEFAULT '04:00',
ADD COLUMN     "opening_hours" JSONB;
