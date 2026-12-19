import { zodResolver } from '@hookform/resolvers/zod';
import { type BranchDetail } from '@shopflow/contracts';
import { useState, type SyntheticEvent } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';

import { t, tf } from '@/i18n';

import {
  branchFormSchema,
  formValues,
  toInput,
  type BranchForm,
  type BranchFormInput,
} from './branch-form';
import { branchConflictOf, useBranchWrite, type BranchWrite } from './branches-api';

export type DialogProblem = { code?: string; form?: string };

function problemOf(error: unknown): DialogProblem {
  const conflict = branchConflictOf(error);
  if (conflict?.reason === 'code_taken') {
    return { code: tf('branches.codeTaken', conflict.branch) };
  }
  if (conflict?.reason === 'code_locked') {
    return { code: t('branches.codeLocked') };
  }
  return { form: t('branches.saveError') };
}

type Options = { token: string; branch?: BranchDetail; onSaved: (message: string) => void };

export type BranchDialogState = {
  form: UseFormReturn<BranchFormInput, unknown, BranchForm>;
  pending: boolean;
  problem: DialogProblem;
  submit: (event: SyntheticEvent) => void;
  activate: () => void;
};

/** Form, save and restart of the A50 detail modal. A refused code is shown under the field. */
export function useBranchDialog({ token, branch, onSaved }: Options): BranchDialogState {
  const write = useBranchWrite(token);
  const [problem, setProblem] = useState<DialogProblem>({});
  const form = useForm<BranchFormInput, unknown, BranchForm>({
    resolver: zodResolver(branchFormSchema),
    defaultValues: formValues(branch),
    mode: 'onBlur',
  });
  const run = (request: BranchWrite, message: string): void => {
    if (write.isPending) {
      return;
    }
    setProblem({});
    write.mutate(request, {
      onSuccess: () => {
        onSaved(message);
      },
      onError: (error) => {
        setProblem(problemOf(error));
      },
    });
  };
  const save = form.handleSubmit((values) => {
    const input = toInput(values);
    if (branch) {
      run({ kind: 'update', id: branch.id, input }, t('branches.saved'));
    } else {
      run({ kind: 'create', input }, t('branches.created'));
    }
  });
  return {
    form,
    pending: write.isPending,
    problem,
    submit: (event) => {
      void save(event);
    },
    activate: () => {
      if (branch) {
        run({ kind: 'activate', id: branch.id }, tf('branches.activated', { name: branch.name }));
      }
    },
  };
}
