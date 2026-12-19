import {
  ERROR_CODES,
  MODIFIERS_PER_GROUP_MAX,
  type Modifier,
  type ModifierGroup,
} from '@shopflow/contracts';

import { t, tf } from '@/i18n';
import { ApiRequestError } from '@/lib/api-client';

import {
  bySort,
  groupInput,
  type ModifierFormValue,
  type ModifierGroupForm,
} from './modifier-group-form';
import { addModifier, createGroup, patchGroup, patchModifier } from './modifier-groups-api';

const CONFLICT_STATUS = 409;

export type Checkpoint = {
  group?: ModifierGroup;
  resequence: boolean;
  values: Map<string, Modifier>;
};
export type ValueFailure = { index: number; message: string };
type Save = {
  token: string;
  checkpoint: Checkpoint;
  appendSort: number;
  form: ModifierGroupForm;
  onAdded: (index: number, id: string) => void;
};

function fieldsChanged<T extends object>(previous: T, next: Partial<T>): Partial<T> {
  const patch: Partial<T> = {};
  for (const field in next) {
    if (next[field] !== previous[field]) {
      patch[field] = next[field];
    }
  }
  return patch;
}

function hasFields(patch: object): boolean {
  return Object.keys(patch).length > 0;
}

function valueInput(
  { name, priceDelta, isActive }: ModifierFormValue,
  sort: number,
): Omit<Modifier, 'id'> {
  return { name, priceDelta, isActive, sort };
}

function valueError(error: unknown, adding: boolean): string {
  if (
    adding &&
    error instanceof ApiRequestError &&
    (error.code === ERROR_CODES.CONFLICT || error.status === CONFLICT_STATUS)
  ) {
    return tf('modifierGroups.limit', { max: MODIFIERS_PER_GROUP_MAX });
  }
  return t('modifierGroups.rowFailed');
}

async function writeValue(
  { token, checkpoint, onAdded }: Save,
  groupId: string,
  { value, index, sort }: { value: ModifierFormValue; index: number; sort: number },
): Promise<ValueFailure | undefined> {
  const previous = value.serverId === undefined ? undefined : checkpoint.values.get(value.serverId);
  const input = valueInput(value, sort);
  try {
    if (previous) {
      const patch = fieldsChanged(previous, input);
      if (hasFields(patch)) {
        const saved = await patchModifier(token, groupId, previous.id, patch);
        checkpoint.values.set(saved.id, saved);
      }
    } else {
      const saved = await addModifier(token, groupId, input);
      checkpoint.values.set(saved.id, saved);
      onAdded(index, saved.id);
    }
    return undefined;
  } catch (error) {
    return { index, message: valueError(error, previous === undefined) };
  }
}

function positionsChanged(checkpoint: Checkpoint, values: ModifierFormValue[]): boolean {
  const saved = Array.from(checkpoint.values.values()).sort(bySort);
  return (
    values.length !== saved.length ||
    values.some((value, index) => value.serverId !== saved[index]?.id)
  );
}

async function writeValues(job: Save, groupId: string): Promise<ValueFailure[]> {
  const { checkpoint, form } = job;
  checkpoint.resequence ||= positionsChanged(checkpoint, form.values);
  const entries = form.values.map((value, index) => {
    const oldSort =
      value.serverId === undefined ? undefined : checkpoint.values.get(value.serverId)?.sort;
    return { value, index, sort: checkpoint.resequence ? index : (oldSort ?? index) };
  });
  const failures: ValueFailure[] = [];
  const ordered = [
    ...entries.filter(({ value }) => value.serverId !== undefined),
    ...entries.filter(({ value }) => value.serverId === undefined),
  ];
  for (const entry of ordered) {
    const failure = await writeValue(job, groupId, entry);
    if (failure) {
      failures.push(failure);
    }
  }
  return failures;
}

export async function saveGroup(job: Save): Promise<ValueFailure[]> {
  const { token, checkpoint, form, appendSort } = job;
  const input = groupInput(form);
  const previous = checkpoint.group;
  if (!previous) {
    await createGroup(token, {
      ...input,
      sort: appendSort,
      modifiers: form.values.map(valueInput),
    });
    return [];
  }
  const patch = fieldsChanged(previous, input);
  if (hasFields(patch)) {
    checkpoint.group = await patchGroup(token, previous.id, patch);
  }
  return writeValues(job, previous.id);
}
