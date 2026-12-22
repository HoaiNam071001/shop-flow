-- A53: payment methods per branch, receiving bank accounts and organization-wide rounding.
-- CreateEnum
CREATE TYPE "payment_method_kind" AS ENUM ('cash', 'transfer', 'vietqr', 'card', 'wallet');

-- CreateEnum
CREATE TYPE "payment_rounding_mode" AS ENUM ('nearest', 'down', 'up');

-- CreateTable
CREATE TABLE "bank_accounts" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "bank_code" VARCHAR(10) NOT NULL,
    "account_number" VARCHAR(19) NOT NULL,
    "account_name" VARCHAR(60) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branch_payment_methods" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "kind" "payment_method_kind" NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "sort" INTEGER NOT NULL DEFAULT 0,
    "bank_account_id" UUID,
    "transfer_prefix" VARCHAR(8) NOT NULL DEFAULT '',
    "allow_manual_confirm" BOOLEAN NOT NULL DEFAULT true,
    "require_reference" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "branch_payment_methods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_settings" (
    "organization_id" UUID NOT NULL,
    "rounding_unit" INTEGER NOT NULL DEFAULT 0,
    "rounding_mode" "payment_rounding_mode" NOT NULL DEFAULT 'nearest',
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "payment_settings_pkey" PRIMARY KEY ("organization_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_bank_accounts_organization_id_bank_number" ON "bank_accounts"("organization_id", "bank_code", "account_number");

-- CreateIndex
CREATE INDEX "idx_branch_payment_methods_organization_id" ON "branch_payment_methods"("organization_id");

-- CreateIndex
CREATE INDEX "idx_branch_payment_methods_bank_account_id" ON "branch_payment_methods"("bank_account_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_branch_payment_methods_branch_id_kind" ON "branch_payment_methods"("branch_id", "kind");

-- AddForeignKey
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_payment_methods" ADD CONSTRAINT "branch_payment_methods_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_payment_methods" ADD CONSTRAINT "branch_payment_methods_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_payment_methods" ADD CONSTRAINT "branch_payment_methods_bank_account_id_fkey" FOREIGN KEY ("bank_account_id") REFERENCES "bank_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_settings" ADD CONSTRAINT "payment_settings_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Rules the Prisma schema cannot state.
ALTER TABLE "bank_accounts" ADD CONSTRAINT "ck_bank_accounts_number" CHECK ("account_number" ~ '^[0-9]{6,19}$');
ALTER TABLE "bank_accounts" ADD CONSTRAINT "ck_bank_accounts_name" CHECK ("account_name" ~ '^[A-Z0-9 ]{3,60}$');
ALTER TABLE "branch_payment_methods" ADD CONSTRAINT "ck_branch_payment_methods_cash_on" CHECK ("kind" <> 'cash' OR "enabled");
ALTER TABLE "branch_payment_methods" ADD CONSTRAINT "ck_branch_payment_methods_wallet_off" CHECK ("kind" <> 'wallet' OR NOT "enabled");
ALTER TABLE "branch_payment_methods" ADD CONSTRAINT "ck_branch_payment_methods_account" CHECK ("bank_account_id" IS NULL OR "kind" IN ('transfer', 'vietqr'));
ALTER TABLE "branch_payment_methods" ADD CONSTRAINT "ck_branch_payment_methods_prefix" CHECK ("transfer_prefix" ~ '^[A-Za-z0-9]{0,8}$');
ALTER TABLE "payment_settings" ADD CONSTRAINT "ck_payment_settings_rounding_unit" CHECK ("rounding_unit" IN (0, 100, 500, 1000));
