import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import {
  useForm,
  FormProvider,
  type FieldValues,
  type DefaultValues,
  type UseFormReturn,
} from 'react-hook-form';
import type { z } from 'zod';

import { t, type MessageKey } from '@/i18n';
import { ApiRequestError } from '@/lib/api-client';

import styles from './catalog.module.css';
import { products } from './data';

type Props<T extends FieldValues, U extends FieldValues> = {
  schema: z.ZodType<U, z.ZodTypeDef, T>;
  initial: DefaultValues<T>;
  submit: (input: U) => Promise<unknown>;
  resource: string;
  action?: MessageKey;
  conflict?: MessageKey;
  children: ReactNode;
};
const CONFLICT_STATUS = 409;
export function Editor<T extends FieldValues, U extends FieldValues>({
  schema,
  initial,
  submit,
  resource,
  action,
  conflict,
  children,
}: Props<T, U>): ReactNode {
  const form = useEditorForm<T, U>(schema, initial);
  const save = useSave({
    submit,
    resource,
    reset: () => {
      if (action) {
        form.reset(initial);
      }
    },
  });
  const duplicate = save.error instanceof ApiRequestError && save.error.status === CONFLICT_STATUS;
  return (
    <FormProvider {...form}>
      <form
        noValidate
        onChange={() => {
          if (!save.isPending) {
            save.reset();
          }
        }}
        onSubmit={(event) => {
          void form.handleSubmit((values) => {
            save.mutate(values);
          })(event);
        }}
      >
        <fieldset disabled={save.isPending}>
          <div className={styles.row}>
            {children}
            <button>{t(action ?? 'saveChanges')}</button>
          </div>
          <SaveStatus isError={save.isError} isSuccess={save.isSuccess}>
            {duplicate && conflict ? conflict : 'saveFailed'}
          </SaveStatus>
        </fieldset>
      </form>
    </FormProvider>
  );
}
function useEditorForm<T extends FieldValues, U extends FieldValues>(
  schema: Props<T, U>['schema'],
  initial: DefaultValues<T>,
): UseFormReturn<T, unknown, U> {
  return useForm<T, unknown, U>({
    resolver: zodResolver(schema),
    defaultValues: initial,
    mode: 'onBlur',
  });
}
function SaveStatus({
  isError,
  isSuccess,
  children,
}: {
  isError: boolean;
  isSuccess: boolean;
  children: MessageKey;
}): ReactNode {
  if (isError) {
    return <span role="alert">{t(children)}</span>;
  }
  return isSuccess ? <span role="status">{t('saved')}</span> : null;
}
function useSave<U>({
  submit,
  resource,
  reset,
}: {
  submit: (input: U) => Promise<unknown>;
  resource: string;
  reset: () => void;
}) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: submit,
    onSuccess: async () => {
      await Promise.all(
        Array.from(new Set([resource, products])).map(async (key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      );
      reset();
    },
  });
}
