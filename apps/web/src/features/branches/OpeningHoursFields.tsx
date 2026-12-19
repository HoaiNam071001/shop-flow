import { Badge, Button, Checkbox } from '@shopflow/ui';
import { type ReactNode } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { t, tf } from '@/i18n';

import { isOvernight, type BranchFormInput } from './branch-form';
import { DAYS, type Day } from './branch-labels';
import styles from './branches.module.css';

function DayTimes({ day, name }: { day: Day; name: string }): ReactNode {
  const { register, formState } = useFormContext<BranchFormInput>();
  const value = useWatch<BranchFormInput, Day['path']>({ name: day.path });
  const invalid = formState.errors.openingHours?.[day.index]?.closes !== undefined;
  if (!value.isOpen) {
    return <span className={styles.muted}>{t('branches.closedAllDay')}</span>;
  }
  return (
    <span className={styles.times}>
      <input
        type="time"
        className={styles.time}
        aria-label={tf('branches.opensAt', { day: name })}
        {...register(`${day.path}.opens`)}
      />
      –
      <input
        type="time"
        className={styles.time}
        aria-label={tf('branches.closesAt', { day: name })}
        aria-invalid={invalid || undefined}
        {...register(`${day.path}.closes`)}
      />
      {isOvernight(value) ? <Badge>{t('branches.overnight')}</Badge> : null}
      {invalid ? (
        <span className={styles.error} role="alert">
          {t('branches.hoursInvalid')}
        </span>
      ) : null}
    </span>
  );
}

function DayRow({ day }: { day: Day }): ReactNode {
  const { register } = useFormContext<BranchFormInput>();
  const name = t(day.label);
  return (
    <div className={styles.day}>
      <span>{name}</span>
      <span className={styles.times}>
        <Checkbox
          aria-label={tf('branches.dayOpen', { day: name })}
          {...register(`${day.path}.isOpen`)}
        />
        <span aria-hidden="true">{t('branches.open')}</span>
      </span>
      <DayTimes day={day} name={name} />
    </div>
  );
}

/** Seven day rows, Monday first, and a shortcut to copy Monday to every day. */
export function OpeningHoursFields(): ReactNode {
  const { getValues, setValue } = useFormContext<BranchFormInput>();
  const copyMonday = (): void => {
    const monday = getValues(DAYS[0].path);
    for (const day of DAYS) {
      setValue(day.path, { ...monday }, { shouldDirty: true });
    }
  };
  return (
    <fieldset className={styles.fieldset}>
      <legend>{t('branches.section.hours')}</legend>
      <div className={styles.hours}>
        {DAYS.map((day) => (
          <DayRow key={day.path} day={day} />
        ))}
      </div>
      <div>
        <Button type="button" size="sm" variant="secondary" onClick={copyMonday}>
          {t('branches.copyHours')}
        </Button>
      </div>
    </fieldset>
  );
}
