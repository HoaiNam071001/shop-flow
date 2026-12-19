import { zodResolver } from '@hookform/resolvers/zod';
import { type Staff } from '@shopflow/contracts';
import { useState, type SyntheticEvent } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';

import { t, tf } from '@/i18n';

import { staffConflictOf, useStaffWrite, type StaffWrite } from './staff-api';
import {
  createFormSchema,
  editFormSchema,
  formValues,
  toGrantInputs,
  type StaffForm,
  type StaffFormInput,
} from './staff-form';

export type Problem = { email?: string; form?: string };

function problemOf(error: unknown): Problem {
  const conflict = staffConflictOf(error);
  if (conflict?.reason === 'email_taken') {
    return { email: tf('staff.emailTaken', conflict.staff) };
  }
  if (conflict?.reason === 'last_owner') {
    return { form: t('staff.lastOwner') };
  }
  return { form: t('staff.saveError') };
}

type Options = { token: string; staff?: Staff; onSaved: (message: string) => void };

export type StaffDialogState = {
  form: UseFormReturn<StaffFormInput, unknown, StaffForm>;
  pending: boolean;
  problem: Problem;
  submit: (event: SyntheticEvent) => void;
};

function requestOf(values: StaffForm, staff?: Staff): StaffWrite {
  const grants = toGrantInputs(values.grants);
  if (staff) {
    return { kind: 'update', id: staff.id, input: { name: values.name, grants } };
  }
  return {
    kind: 'create',
    input: { name: values.name, email: values.email, password: values.password, grants },
  };
}

/** Form and save of the A40 modal. A refused email is shown under its field. */
export function useStaffDialog({ token, staff, onSaved }: Options): StaffDialogState {
  const write = useStaffWrite(token);
  const [problem, setProblem] = useState<Problem>({});
  const form = useForm<StaffFormInput, unknown, StaffForm>({
    resolver: zodResolver(staff ? editFormSchema : createFormSchema),
    defaultValues: formValues(staff),
    mode: 'onBlur',
  });
  const save = form.handleSubmit((values) => {
    if (write.isPending) {
      return;
    }
    setProblem({});
    write.mutate(requestOf(values, staff), {
      onSuccess: () => {
        onSaved(t(staff ? 'staff.saved' : 'staff.created'));
      },
      onError: (error) => {
        setProblem(problemOf(error));
      },
    });
  });
  return {
    form,
    pending: write.isPending,
    problem,
    submit: (event) => {
      void save(event);
    },
  };
}
