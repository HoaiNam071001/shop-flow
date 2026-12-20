import { Prisma } from '@prisma/client';

const VIETNAMESE_MARKS = {
  a: 'àáảãạăằắẳẵặâầấẩẫậ',
  e: 'èéẻẽẹêềếểễệ',
  i: 'ìíỉĩị',
  o: 'òóỏõọôồốổỗộơờớởỡợ',
  u: 'ùúủũụưừứửữự',
  y: 'ỳýỷỹỵ',
  d: 'đ',
};

const letters = Object.entries(VIETNAMESE_MARKS);
const marked = letters.map(([, variants]) => variants).join('');
const plain = letters.map(([letter, variants]) => letter.repeat(variants.length)).join('');

export function normalizeProductSearch(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
}

export function nameSearchSql(column: Prisma.Sql, query: string): Prisma.Sql {
  return Prisma.sql`strpos(translate(lower(${column}), ${marked}, ${plain}), ${normalizeProductSearch(query)}) > 0`;
}

export function productSearchSql(query: string | undefined): Prisma.Sql {
  if (query === undefined) {
    return Prisma.empty;
  }
  const normalized = normalizeProductSearch(query);
  return Prisma.sql`AND (
    ${nameSearchSql(Prisma.sql`products.name`, query)}
    OR EXISTS (
      SELECT 1 FROM product_variants AS variant
      WHERE variant.organization_id = products.organization_id
        AND variant.product_id = products.id
        AND strpos(lower(variant.sku), ${normalized}) > 0
    )
  )`;
}
