import { type Role } from '@shopflow/contracts';

import { ROLE_DEFINITIONS } from '@/seed/role-definitions';

import { type RoleRecord } from './roles.types';

/** Default roles inherit by definition (data in the seed); a custom role never does. */
export function toRole(record: RoleRecord): Role {
  const inherits = record.isSystem
    ? (ROLE_DEFINITIONS.find((definition) => definition.key === record.key)?.inherits ?? [])
    : [];
  return { ...record, inherits: [...inherits] };
}

/** Lower case without diacritics, so "Thu ngân" and "thu ngan" are the same name. */
export function normalizeName(name: string): string {
  return name.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
}
