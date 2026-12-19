import {
  STAFF_PASSWORD_MIN_LENGTH,
  STAFF_NAME_MAX_LENGTH,
  type Staff,
  type StaffGrantInput,
} from '@shopflow/contracts';
import { z } from 'zod';

/** Scope value of "Toàn chuỗi" in the form: a select cannot hold null. */
export const ORG_WIDE = '';

const grant = z.object({ roleId: z.string().min(1), branchId: z.string() });

const base = {
  name: z.string().trim().min(1).max(STAFF_NAME_MAX_LENGTH),
  grants: z.array(grant),
};

type Grant = z.infer<typeof grant>;
const sameScope = (grants: readonly Grant[]): boolean =>
  new Set(grants.map((item) => `${item.roleId}|${item.branchId}`)).size !== grants.length;

/** A new account: a valid email and a first password. */
export const createFormSchema = z
  .object({
    ...base,
    email: z.string().trim().email(),
    password: z.string().min(STAFF_PASSWORD_MIN_LENGTH),
  })
  .refine((form) => !sameScope(form.grants), { path: ['grants'], message: 'duplicate' });

/** An existing account: the email and password are not edited here. */
export const editFormSchema = z
  .object({ ...base, email: z.string(), password: z.string() })
  .refine((form) => !sameScope(form.grants), { path: ['grants'], message: 'duplicate' });

export type StaffFormInput = z.input<typeof createFormSchema>;
export type StaffForm = z.output<typeof createFormSchema>;

export function formValues(staff?: Staff): StaffFormInput {
  return {
    name: staff?.name ?? '',
    email: staff?.email ?? '',
    password: '',
    grants: (staff?.grants ?? []).map((item) => ({
      roleId: item.roleId,
      branchId: item.branchId ?? ORG_WIDE,
    })),
  };
}

export const toGrantInputs = (grants: readonly Grant[]): StaffGrantInput[] =>
  grants.map((item) => ({ roleId: item.roleId, branchId: item.branchId || null }));
