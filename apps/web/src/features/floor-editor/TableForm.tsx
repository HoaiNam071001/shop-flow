import { FLOOR_TABLE_CODE_MAX } from '@shopflow/contracts';
import { Button, TextField } from '@shopflow/ui';
import { type SubmitEventHandler, type ReactNode } from 'react';
import { Controller } from 'react-hook-form';

import { FormDropdown } from '@/components/FormDropdown';
import { t, tf } from '@/i18n';

import styles from './floor-editor.module.css';
import type { FloorZone } from './floor-geometry';
import type { TableEditor } from './use-floor-table';

type Props = {
  editor: TableEditor;
  zones: FloorZone[];
  onSubmit: SubmitEventHandler<HTMLFormElement>;
  onExtend: () => void;
  onCancel: () => void;
  onRemove: () => void;
  disabled: boolean;
};

function codeMessage(type: string | undefined, message: string): string {
  if (type === 'too_small') {
    return t('floor.enterCode');
  }
  return type === 'too_big' ? tf('floor.codeLength', { max: FLOOR_TABLE_CODE_MAX }) : message;
}

function fields({ editor, zones, disabled }: Props): ReactNode {
  const {
    register,
    control,
    formState: { errors },
  } = editor.form;
  const codeError = errors.code?.message;
  return (
    <>
      <Controller
        control={control}
        name="code"
        render={({ field }) => (
          <TextField
            label={t('floor.code')}
            autoComplete="off"
            maxLength={FLOOR_TABLE_CODE_MAX}
            error={codeError && codeMessage(errors.code?.type, codeError)}
            disabled={disabled}
            {...field}
            onChange={(event) => {
              field.onChange(event.target.value.toUpperCase());
            }}
          />
        )}
      />
      <TextField
        label={t('floor.seats')}
        type="number"
        min={1}
        disabled={disabled}
        error={errors.seats && t('invalid')}
        {...register('seats', { valueAsNumber: true })}
      />
      {/* Zones are managed in this editor through the + Khu vực action. */}
      <FormDropdown
        control={control}
        name="zone"
        label={t('floor.zones')}
        disabled={disabled}
        options={zones.map((zone, index) => ({ value: String(index), label: zone.name }))}
      />
    </>
  );
}

function actions({ editor, onExtend, onCancel, onRemove, disabled }: Props): ReactNode {
  return (
    <>
      <div className={styles.strip}>
        <Button type="button" size="sm" variant="secondary" disabled={disabled} onClick={onExtend}>
          {t('floor.extend')}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={disabled}
          onClick={editor.turn}
        >
          {t('floor.rotate')}
        </Button>
      </div>
      <div className={styles.strip}>
        <Button type="submit" size="sm" disabled={disabled}>
          {t('floor.apply')}
        </Button>
        <Button type="button" size="sm" variant="secondary" disabled={disabled} onClick={onCancel}>
          {t('floor.cancel')}
        </Button>
      </div>
      {editor.draft?.table && (
        <Button type="button" size="sm" variant="danger" disabled={disabled} onClick={onRemove}>
          {t('floor.remove')}
        </Button>
      )}
    </>
  );
}

export function TableForm(props: Props): ReactNode {
  const { editor, onSubmit } = props;
  const { draft, form } = editor;
  if (!draft) {
    return null;
  }
  const placement = form.formState.errors.root?.placement?.message;
  return (
    <aside className={styles.properties} hidden={draft.folded}>
      <form className={styles.stack} onSubmit={onSubmit} noValidate>
        <h2>{t(draft.table ? 'floor.tableProperties' : 'floor.createTable')}</h2>
        {fields(props)}
        <span>{tf('floor.cells', { count: draft.cells.length })}</span>
        {placement && (
          <p role="alert" className={styles.error}>
            {placement}
          </p>
        )}
        {actions(props)}
      </form>
    </aside>
  );
}
