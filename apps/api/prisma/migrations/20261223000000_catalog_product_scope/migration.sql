-- CreateEnum
CREATE TYPE "product_scope_mode" AS ENUM ('all', 'only', 'except');

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "scope_mode" "product_scope_mode" NOT NULL DEFAULT 'all';

-- CreateTable
CREATE TABLE "product_branch_scopes" (
    "product_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,

    CONSTRAINT "product_branch_scopes_pkey" PRIMARY KEY ("product_id","branch_id")
);

-- CreateIndex
CREATE INDEX "idx_product_branch_scopes_branch_id" ON "product_branch_scopes"("branch_id");

-- CreateIndex
CREATE INDEX "idx_product_branch_scopes_organization_id" ON "product_branch_scopes"("organization_id");

-- AddForeignKey
ALTER TABLE "product_branch_scopes" ADD CONSTRAINT "product_branch_scopes_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_branch_scopes" ADD CONSTRAINT "product_branch_scopes_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_branch_scopes" ADD CONSTRAINT "product_branch_scopes_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

