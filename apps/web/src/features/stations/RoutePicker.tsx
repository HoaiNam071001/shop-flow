import type { KitchenSetup } from '@shopflow/contracts';
import type { ReactNode } from 'react';
import { Controller, type Control } from 'react-hook-form';

import { CheckboxGroup } from '@/components/CheckboxGroup';
import { SettingsLink } from '@/components/SettingsLink';
import { tf } from '@/i18n';

import type { StationForm } from './station-form';
import { ownerOf, type RouteKind } from './station-routes';
import styles from './stations.module.css';

type Props = {
  control: Control<StationForm>;
  name: RouteKind;
  label: string;
  hint?: string;
  empty: string;
  items: readonly { id: string; name: string }[];
  link: { href: string; label: string };
  context: { setup: KitchenSetup; editingId?: string; disabled: boolean; changed: () => void };
};

/** Product types or categories a station takes; each one says which other station has it now. */
export function RoutePicker({
  control,
  name,
  label,
  hint,
  empty,
  items,
  link,
  context,
}: Props): ReactNode {
  const options = items.map((item) => {
    const owner = ownerOf(context.setup, name, item.id, context.editingId);
    return {
      value: item.id,
      label: owner ? tf('stations.ownedBy', { name: item.name, station: owner.name }) : item.name,
    };
  });
  return (
    <div className={styles.routes}>
      <span className={styles.manage}>
        <SettingsLink link={link} />
      </span>
      {options.length === 0 ? (
        <p className={styles.hint}>{empty}</p>
      ) : (
        <Controller
          control={control}
          name={name}
          render={({ field }) => (
            <CheckboxGroup
              label={label}
              hint={hint}
              options={options}
              value={field.value}
              disabled={context.disabled}
              onBlur={field.onBlur}
              onChange={(value) => {
                field.onChange(value);
                context.changed();
              }}
            />
          )}
        />
      )}
    </div>
  );
}
