import type { PriceBook as Row } from '@prisma/client';
import type { PriceBook } from '@shopflow/contracts';

export function toPriceBook({
  id,
  name,
  branchId,
  validFrom,
  validTo,
  isActive,
  priority,
}: Pick<
  Row,
  'id' | 'name' | 'branchId' | 'validFrom' | 'validTo' | 'isActive' | 'priority'
>): PriceBook {
  return {
    id,
    name,
    branchId,
    validFrom: validFrom?.toISOString() ?? null,
    validTo: validTo?.toISOString() ?? null,
    isActive,
    priority,
  };
}
