-- CreateIndex
CREATE INDEX "idx_products_attributes_gin" ON "products" USING GIN ("attributes" jsonb_path_ops);

