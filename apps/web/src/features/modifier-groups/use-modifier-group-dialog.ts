import { zodResolver } from '@hookform/resolvers/zod';
import type { ModifierGroup } from '@shopflow/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';

import { modifierGroupsKey, type ModifierGroupsCaller } from '@/lib/modifier-groups-query';

import {
  defaultValues,
  modifierGroupFormSchema,
  valuePath,
  type ModifierGroupForm,
} from './modifier-group-form';
import { saveGroup, type Checkpoint } from './modifier-group-writes';

type Submission = { values: ModifierGroupForm; ids: string[] };

export type ModifierGroupDialogProps = {
  caller: ModifierGroupsCaller;
  group?: ModifierGroup;
  appendSort: number;
  manage: boolean;
  onClose: () => void;
  onSaved: () => void;
};

function useEditorForm(group?: ModifierGroup) {
  const form = useForm<ModifierGroupForm>({
    resolver: zodResolver(modifierGroupFormSchema),
    mode: 'onBlur',
    defaultValues: defaultValues(group),
  });
  return { form, rows: useFieldArray({ control: form.control, name: 'values' }) };
}

export function useModifierGroupDialog(
  props: ModifierGroupDialogProps,
): ReturnType<typeof useDialogState> {
  const { group, caller, appendSort } = props;
  const client = useQueryClient();
  const { form, rows } = useEditorForm(group);
  const checkpoint = useRef<Checkpoint>({
    group,
    resequence: false,
    values: new Map(group?.modifiers.map((value) => [value.id, value])),
  });
  const mutation = useMutation({
    mutationFn: async ({ values, ids }: Submission) => {
      const failures = await saveGroup({
        token: caller.token,
        checkpoint: checkpoint.current,
        appendSort,
        form: values,
        onAdded: (index, id) => {
          form.setValue(`${valuePath(index)}.serverId`, id);
        },
      });
      return new Map(
        failures.flatMap(({ index, message }) => {
          const id = ids[index];
          return id === undefined ? [] : [[id, message]];
        }),
      );
    },
    onSettled: () => client.invalidateQueries({ queryKey: modifierGroupsKey(caller.userId) }),
  });
  return useDialogState({ props, form, rows, mutation });
}

type DialogContext = ReturnType<typeof useEditorForm> & {
  props: ModifierGroupDialogProps;
  mutation: ReturnType<typeof useMutation<Map<string, string>, Error, Submission>>;
};

function useDialogState({ props, form, rows, mutation }: DialogContext) {
  const lock = useRef(false);
  function submit(values: ModifierGroupForm): void {
    if (!props.manage || lock.current) {
      return;
    }
    lock.current = true;
    mutation.mutate(
      { values, ids: rows.fields.map(({ id }) => id) },
      {
        onSuccess: (remaining) => {
          if (remaining.size === 0) {
            props.onSaved();
          }
        },
        onSettled: () => {
          lock.current = false;
        },
      },
    );
  }
  function close(): void {
    if (!lock.current) {
      props.onClose();
    }
  }
  return {
    form,
    rows,
    failures: mutation.data,
    busy: mutation.isPending,
    error: mutation.isError,
    submit,
    close,
  };
}
