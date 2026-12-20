import { zodResolver } from '@hookform/resolvers/zod';
import {
  FLOOR_GRID_MIN,
  FLOOR_GRID_MAX,
  FLOOR_ZONE_NAME_MAX,
  floorZoneSizeSchema,
  floorZoneRenameSchema,
} from '@shopflow/contracts';
import { Button, Modal, TextField } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { z } from 'zod';

import { t, type MessageKey } from '@/i18n';

import styles from './floor-editor.module.css';
import type { FloorZone } from './floor-geometry';
import { emptyZone } from './hydrate-floor';
import { changeZone, type ZoneAction, type ZoneSettings } from './zone-settings';

const TITLE: Record<ZoneAction, MessageKey> = {
  add: 'floor.add',
  rename: 'floor.renameZone',
  size: 'floor.size',
};
const settingsSchema = floorZoneSizeSchema.extend({
  name: floorZoneRenameSchema.shape.name.or(z.literal('')),
});
type Props = {
  action: ZoneAction;
  zones: FloorZone[];
  index: number;
  commit: (zones: FloorZone[], index: number) => void;
  close: () => void;
};

function dimensions(form: UseFormReturn<ZoneSettings>): ReactNode {
  const {
    register,
    formState: { errors },
  } = form;
  return (
    <>
      <TextField
        label={t('floor.width')}
        type="number"
        min={FLOOR_GRID_MIN}
        max={FLOOR_GRID_MAX}
        error={errors.width && t('invalid')}
        {...register('width', { valueAsNumber: true })}
      />
      <TextField
        label={t('floor.height')}
        type="number"
        min={FLOOR_GRID_MIN}
        max={FLOOR_GRID_MAX}
        error={errors.height && t('invalid')}
        {...register('height', { valueAsNumber: true })}
      />
    </>
  );
}

function settingsFields(action: ZoneAction, form: UseFormReturn<ZoneSettings>): ReactNode {
  const { errors } = form.formState;
  if (action !== 'size') {
    return (
      <TextField
        label={t('floor.zoneName')}
        maxLength={FLOOR_ZONE_NAME_MAX}
        error={(errors.name ?? errors.root?.zone) && t('floor.differentName')}
        {...form.register('name')}
      />
    );
  }
  const message = errors.root?.zone?.message;
  return (
    <>
      {dimensions(form)}
      {message && (
        <p className={styles.error} role="alert">
          {message}
        </p>
      )}
    </>
  );
}

function footer(formId: string, close: () => void): ReactNode {
  return (
    <>
      <Button type="submit" size="sm" form={formId}>
        {t('floor.apply')}
      </Button>
      <Button type="button" size="sm" variant="secondary" onClick={close}>
        {t('floor.cancel')}
      </Button>
    </>
  );
}

export function ZoneDialog({ action, zones, index, commit, close }: Props): ReactNode {
  const { width, height, name } = zones[index] ?? emptyZone('');
  const form = useForm<ZoneSettings>({
    defaultValues: { name: action === 'rename' ? name : '', width, height },
    resolver: zodResolver(settingsSchema),
    mode: 'onBlur',
  });
  const formId = useId();
  const submit = form.handleSubmit((values) => {
    const result = changeZone(action, values, zones, index);
    if ('error' in result) {
      form.setError('root.zone', { message: t(result.error) });
      return;
    }
    commit(result.zones, result.index);
    close();
  });
  return (
    <Modal
      open
      title={t(TITLE[action])}
      closeLabel={t('close')}
      onClose={close}
      footer={footer(formId, close)}
    >
      <form
        id={formId}
        className={styles.stack}
        noValidate
        onSubmit={(event) => {
          void submit(event);
        }}
      >
        {settingsFields(action, form)}
      </form>
    </Modal>
  );
}
