import { zodResolver } from '@hookform/resolvers/zod';
import {
  createStationSchema,
  updateStationSchema,
  stationSchema,
  type Station,
} from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { t } from '@/i18n';
import { patchJson, postJson } from '@/lib/api-client';
import { conflict } from '@/lib/kitchen';
import type { Access } from '@/lib/pages';
type Props = {
  station: Station | undefined;
  categories: { id: string; name: string }[];
  access: Access;
  path: string;
  pick: (id: string) => void;
};
type Values = z.input<typeof createStationSchema> & { isActive?: boolean };
function useEditor({ access: { token, userId }, station, path, pick }: Props) {
  const client = useQueryClient();
  const form = useForm<Values>({
    mode: 'onBlur',
    resolver: zodResolver(station ? updateStationSchema.required() : createStationSchema),
    defaultValues: defaults(station),
  });
  const save = useMutation({
    mutationFn: (body: Values) =>
      station
        ? patchJson(path + '/' + station.id, stationSchema, { token, body })
        : postJson(path, stationSchema, { token, body }),
    onSuccess: async (data) => {
      await client.invalidateQueries({ queryKey: [path, userId] });
      pick(data.id);
    },
  });
  const submit = form.handleSubmit((data) => {
    save.mutate(data);
  });
  return { register: form.register, errors: form.formState.errors, submit, save };
}
export function StationForm(props: Props): ReactNode {
  const { register, errors, submit, save } = useEditor(props);
  return (
    <form
      noValidate
      onSubmit={(event) => {
        void submit(event);
      }}
    >
      <label>
        {t('stationName')}
        <input {...register('name')} />
      </label>
      {errors.name && <span role="alert">{t('invalid')}</span>}
      <label>
        {t('stationSort')}
        <input type="number" {...register('sort', { valueAsNumber: true })} />
      </label>
      {errors.sort && <span role="alert">{t('invalid')}</span>}
      <label>
        <input type="checkbox" {...register('isDefault')} />
        {t('stationDefault')}
      </label>
      {props.station && (
        <label>
          <input type="checkbox" {...register('isActive')} />
          {t('stationActive')}
        </label>
      )}
      <label>
        {t('category')}
        <select multiple {...register('categoryIds')}>
          {props.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      {!props.categories.length && t('noData')}
      {errors.categoryIds && <span role="alert">{t('invalid')}</span>}
      {save.isError && (
        <span role="alert">{t(conflict(save.error) ? 'stationConflict' : 'saveFailed')}</span>
      )}
      <Button type="submit" disabled={save.isPending}>
        {t('saveChanges')}
      </Button>
    </form>
  );
}

function defaults(station: Station | undefined) {
  return {
    name: station?.name ?? '',
    sort: station?.sort ?? 0,
    isDefault: station?.isDefault ?? false,
    categoryIds: station?.categoryIds ?? [],
    ...(station ? { isActive: station.isActive } : {}),
  };
}
