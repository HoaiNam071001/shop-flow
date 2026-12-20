-- AlterTable
ALTER TABLE "branches" ADD COLUMN "order_flow" JSONB NOT NULL DEFAULT '{"optionalSteps":["in_progress","ready","served"]}';
