import { zodResolver } from '@hookform/resolvers/zod';
import type { ProductType } from '@shopflow/contracts';
import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';

import { t } from '@/i18n';

import type { AttributeFailure } from './attribute-writes';
import { isConflict } from './product-types-api';
import {
  attributeFormSchema,
  formIndex,
  formValues,
  typeFormSchema,
  type TypeForm,
} from './type-form';
import { useTypeMutations, type WriteResult } from './use-type-mutations';

export type DialogProps = {
  token: string;
  type?: ProductType;
  onClose: () => void;
  onSaved: (text: string) => void;
};

export type DialogState = {
  form: UseFormReturn<TypeForm>;
  current?: ProductType;
  failures: AttributeFailure[];
  pending: boolean;
  writing: boolean;
  confirming: boolean;
  error?: string;
  submit: (event: SubmitEvent<HTMLFormElement>) => void;
  retry: (failure: AttributeFailure) => void;
  close: () => void;
  setConfirming: (active: boolean) => void;
  changeStatus: () => void;
};

function showConflict(form: UseFormReturn<TypeForm>, { index, conflict }: AttributeFailure): void {
  if (conflict) {
    form.setError(`attributes.${formIndex(index)}.key`, {
      type: 'server',
      message: t('productTypes.attributeConflict'),
    });
  }
}

function useExclusiveWrite(onError: () => void): {
  run: (work: () => Promise<void>) => Promise<void>;
  busy: () => boolean;
} {
  const active = useRef(false);
  return {
    busy: () => active.current,
    run: async (work) => {
      if (active.current) {
        return;
      }
      active.current = true;
      try {
        await work();
      } catch {
        onError();
      } finally {
        active.current = false;
      }
    },
  };
}

function useConflictFocus(form: UseFormReturn<TypeForm>, writing: boolean): void {
  const serverError = form.formState.errors.key?.type === 'server';
  const { setFocus } = form;
  useEffect(() => {
    if (serverError && !writing) {
      setFocus('key');
    }
  }, [serverError, setFocus, writing]);
}

const FORM_OPTIONS = { resolver: zodResolver(typeFormSchema), mode: 'onBlur' } as const;

export function useProductTypeDialog({ token, type, onClose, onSaved }: DialogProps): DialogState {
  const form = useForm<TypeForm>({ ...FORM_OPTIONS, defaultValues: formValues(type) });
  const mutation = useTypeMutations(token);
  const [partial, setPartial] = useState<WriteResult>();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const { run, busy } = useExclusiveWrite(() => {
    setError(t('productTypes.saveError'));
  });
  const current = partial?.type ?? type;
  const operations = { form, mutation, type, onSaved };
  const save = useSaveType(operations, setPartial, setError);
  const retry = useRetryAttribute(operations, partial, setPartial);
  useConflictFocus(form, mutation.isPending);
  return {
    form,
    current,
    error,
    confirming,
    setConfirming,
    failures: partial?.failures ?? [],
    pending: mutation.isPending || form.formState.isSubmitting,
    writing: mutation.isPending,
    close: () => {
      if (!busy()) {
        onClose();
      }
    },
    submit: (event) => {
      event.preventDefault();
      if (!partial && !confirming) {
        void run(() => form.handleSubmit(save)(event));
      }
    },
    retry: (failure) => {
      void run(() => retry(failure));
    },
    changeStatus: () => {
      if (current) {
        void run(async () => {
          setError(undefined);
          await mutation.mutateAsync({ kind: 'status', type: current });
          onSaved(t('productTypes.statusSaved'));
        });
      }
    },
  };
}

type Operations = Pick<DialogProps, 'type' | 'onSaved'> & {
  form: UseFormReturn<TypeForm>;
  mutation: ReturnType<typeof useTypeMutations>;
};

function useSaveType(
  { form, mutation, type, onSaved }: Operations,
  setPartial: (result: WriteResult) => void,
  setError: (error?: string) => void,
): (values: TypeForm) => Promise<void> {
  return async (values) => {
    setError(undefined);
    try {
      const result = await mutation.mutateAsync({ kind: 'save', original: type, values });
      if (result.failures.length === 0) {
        onSaved(t(type ? 'productTypes.saved' : 'productTypes.created'));
        return;
      }
      setPartial(result);
      result.failures.forEach((failure) => {
        showConflict(form, failure);
      });
    } catch (error) {
      if (!type && isConflict(error)) {
        form.setError('key', { type: 'server', message: t('productTypes.duplicateType') });
      } else {
        setError(t('productTypes.saveError'));
      }
    }
  };
}

function useRetryAttribute(
  { form, mutation, onSaved }: Operations,
  partial: WriteResult | undefined,
  setPartial: (result: WriteResult) => void,
): (failure: AttributeFailure) => Promise<void> {
  return async (failure) => {
    const path = `attributes.${formIndex(failure.index)}` as const;
    if (!partial || !(await form.trigger(path, { shouldFocus: true }))) {
      return;
    }
    const values = attributeFormSchema.parse(form.getValues(path));
    const result = await mutation.mutateAsync({
      kind: 'retry',
      type: partial.type,
      failure,
      form: values,
    });
    const failures = partial.failures.flatMap((item) =>
      item.index === failure.index ? result.failures : [item],
    );
    if (failures.length === 0) {
      onSaved(t('productTypes.retried'));
    } else {
      setPartial({ type: partial.type, failures });
      result.failures.forEach((item) => {
        showConflict(form, item);
      });
    }
  };
}
