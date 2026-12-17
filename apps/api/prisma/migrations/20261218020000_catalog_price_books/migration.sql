-- CreateTable
CREATE TABLE "price_books" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "branch_id" UUID,
    "name" TEXT NOT NULL,
    "valid_from" TIMESTAMPTZ(3),
    "valid_to" TIMESTAMPTZ(3),
    "priority" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "price_books_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "price_book_items" (
    "organization_id" UUID NOT NULL,
    "price_book_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "price" INTEGER NOT NULL,

    CONSTRAINT "price_book_items_pkey" PRIMARY KEY ("price_book_id","variant_id")
);

-- CreateIndex
CREATE INDEX "price_books_organization_id_id_idx" ON "price_books"("organization_id", "id");

-- CreateIndex
CREATE INDEX "price_books_branch_id_idx" ON "price_books"("branch_id");

-- CreateIndex
CREATE INDEX "price_book_items_organization_id_variant_id_idx" ON "price_book_items"("organization_id", "variant_id");

-- AddForeignKey
ALTER TABLE "price_books" ADD CONSTRAINT "price_books_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_books" ADD CONSTRAINT "price_books_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_book_items" ADD CONSTRAINT "price_book_items_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_book_items" ADD CONSTRAINT "price_book_items_price_book_id_fkey" FOREIGN KEY ("price_book_id") REFERENCES "price_books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_book_items" ADD CONSTRAINT "price_book_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Constraints Prisma cannot express
ALTER TABLE "price_book_items" ADD CONSTRAINT "ck_price_book_items_price_non_negative" CHECK ("price" >= 0);
ALTER TABLE "price_books" ADD CONSTRAINT "ck_price_books_priority_range" CHECK ("priority" BETWEEN 0 AND 1000);
ALTER TABLE "price_books" ADD CONSTRAINT "ck_price_books_valid_range" CHECK ("valid_from" IS NULL OR "valid_to" IS NULL OR "valid_to" > "valid_from");
