import type { KitchenSetup } from '@shopflow/contracts';
import { Checkbox } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';
import { Controller, type Control } from 'react-hook-form';

import { SettingsLink } from '@/components/SettingsLink';
import { tf } from '@/i18n';

import type { StationForm } from './station-form';
import { ownerOf, type RouteKind } from './station-routes';
import styles from './stations.module.css';

type Item = { id: string; name: string };
type Context = { setup: KitchenSetup; editingId?: string; disabled: boolean; changed: () => void };
type Props = {
  control: Control<StationForm>;
  name: RouteKind;
  label: string;
  hint?: string;
  empty: string;
  items: readonly Item[];
  link: { href: string; label: string };
  context: Context;
};

type RowProps = {
  item: Item;
  name: RouteKind;
  context: Context;
  checked: boolean;
  toggle: (on: boolean) => void;
};

function RouteRow({ item, name, context, checked, toggle }: RowProps): ReactNode {
  const id = useId();
  const owner = ownerOf(context.setup, name, item.id, context.editingId);
  return (
    <div className={styles.pickRow}>
      <Checkbox
        label={item.name}
        checked={checked}
        disabled={context.disabled}
        aria-describedby={owner ? id : undefined}
        onChange={({ currentTarget }) => {
          toggle(currentTarget.checked);
        }}
      />
      {owner ? (
        <span id={id} className={styles.where}>
          {tf('stations.ownedBy', { station: owner.name })}
        </span>
      ) : null}
    </div>
  );
}

/** Product types or categories a station takes; each row says which other station has it now. */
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
  const id = useId();
  return (
    <div className={styles.routes} role="group" aria-labelledby={id}>
      <div className={styles.routeHead}>
        <span id={id} className="sf-label">
          {label}
        </span>
        <SettingsLink link={link} />
      </div>
      {items.length === 0 ? <p className={styles.hint}>{empty}</p> : null}
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <div className={styles.pickList}>
            {items.map((item) => (
              <RouteRow
                key={item.id}
                item={item}
                name={name}
                context={context}
                checked={field.value.includes(item.id)}
                toggle={(on) => {
                  field.onChange(
                    on ? [...field.value, item.id] : field.value.filter((v) => v !== item.id),
                  );
                  context.changed();
                }}
              />
            ))}
          </div>
        )}
      />
      {hint && items.length > 0 ? <p className={styles.hint}>{hint}</p> : null}
    </div>
  );
}
