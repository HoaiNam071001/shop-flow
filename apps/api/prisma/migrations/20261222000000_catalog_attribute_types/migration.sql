ALTER TYPE "attribute_data_type" ADD VALUE IF NOT EXISTS 'text';
ALTER TYPE "attribute_data_type" ADD VALUE IF NOT EXISTS 'money';
ALTER TYPE "attribute_data_type" ADD VALUE IF NOT EXISTS 'multiselect';
ALTER TYPE "attribute_data_type" ADD VALUE IF NOT EXISTS 'url';
ALTER TYPE "attribute_data_type" ADD VALUE IF NOT EXISTS 'image';

-- Compare as text so the new labels can be referenced before the migration commits.
ALTER TABLE "attribute_definitions"
  DROP CONSTRAINT "ck_attribute_definitions_options_match_type",
  ADD CONSTRAINT "ck_attribute_definitions_options_match_type"
    CHECK (("data_type"::text IN ('enum', 'multiselect')) = ("options" IS NOT NULL)),
  ADD CONSTRAINT "ck_attribute_definitions_filterable_matches_type"
    CHECK (NOT "filterable" OR "data_type"::text NOT IN ('text', 'image'));
