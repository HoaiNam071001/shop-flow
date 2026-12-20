import { Button, IconButton, type DropdownManage } from '@shopflow/ui';
import { useState, type ReactNode } from 'react';

import { SettingsLink } from '@/components/SettingsLink';
import { t, tf, type MessageKey } from '@/i18n';
import { cx } from '@/lib/cx';

import { ProductGroupPicker } from './ProductGroupPicker';
import buttonStyles from './product-buttons.module.css';
import styles from './product-editor.module.css';

type Choice = { id: string; name: string; detail: string };
type Settings = {
  limit: number;
  manage: DropdownManage;
  title: MessageKey;
  add: MessageKey;
  empty: MessageKey;
  reorder?: boolean;
};
type Props = {
  settings: Settings;
  groups: Choice[];
  value: string[];
  canEdit: boolean;
  onChange: (value: string[]) => void;
  error?: string;
};

type Direction = -1 | 1;

function move(ids: string[], index: number, direction: Direction): string[] {
  const neighbor = index + direction;
  return ids.map((id, at) => {
    if (at === neighbor) {
      return ids[index] ?? id;
    }
    return at === index ? (ids[neighbor] ?? id) : id;
  });
}

function groupActions(props: Props, id: string, name: string, index: number): ReactNode {
  const { value, onChange, settings } = props;
  return (
    <div className={cx(styles.rowActions, buttonStyles.actions)}>
      {settings.reorder ? (
        <>
          <IconButton
            icon="arrow-up"
            variant="ghost"
            label={tf('products.up', { name })}
            disabled={index === 0}
            onClick={() => {
              onChange(move(value, index, -1));
            }}
          />
          <IconButton
            icon="arrow-down"
            variant="ghost"
            label={tf('products.down', { name })}
            disabled={index === value.length - 1}
            onClick={() => {
              onChange(move(value, index, 1));
            }}
          />
        </>
      ) : null}
      <Button
        size="sm"
        variant="secondary"
        aria-label={tf('products.removeGroup', { name })}
        onClick={() => {
          onChange(value.filter((item) => item !== id));
        }}
      >
        {t('products.remove')}
      </Button>
    </div>
  );
}

function groupRows(props: Props): ReactNode {
  const { settings, groups, value, canEdit } = props;
  return value.length ? (
    <div>
      {value.map((id, index) => {
        const group = groups.find((choice) => choice.id === id);
        return (
          <div key={id} className={styles.group}>
            <div className={styles.groupCopy}>
              <SettingsLink link={settings.manage}>
                {group?.name ?? t('products.dash')}
                <span aria-hidden="true">{' ↗'}</span>
              </SettingsLink>
              {group?.detail ? <div className="sf-hint">{group.detail}</div> : null}
            </div>
            {canEdit ? groupActions(props, id, group?.name ?? t('products.group'), index) : null}
          </div>
        );
      })}
    </div>
  ) : (
    <p className="sf-hint">{t(settings.empty)}</p>
  );
}

function groupHeading(
  { settings, value, canEdit }: Props,
  atLimit: boolean,
  open: () => void,
): ReactNode {
  return (
    <div className={cx(styles.sectionHead, buttonStyles.actions)}>
      <div>
        <div className={styles.groupHeading}>
          <h2>{t(settings.title)}</h2>
          <SettingsLink link={settings.manage} />
        </div>
        {settings.reorder ? (
          <small className="sf-hint">
            {tf('products.modifierCount', { count: value.length, max: settings.limit })}
          </small>
        ) : null}
      </div>
      {canEdit ? (
        <Button size="sm" variant="secondary" disabled={atLimit} onClick={open}>
          {t(settings.add)}
        </Button>
      ) : null}
    </div>
  );
}

export function ProductGroupSection(props: Props): ReactNode {
  const { settings, groups, value, onChange, error } = props;
  const [adding, setAdding] = useState(false);
  const choices = groups.filter(({ id }) => !value.includes(id));
  return (
    <section className={styles.surface}>
      {groupHeading(props, value.length >= settings.limit || !choices.length, () => {
        setAdding(true);
      })}
      {groupRows(props)}
      {error ? (
        <p className="sf-error" role="alert">
          {error}
        </p>
      ) : null}
      {adding ? (
        <ProductGroupPicker
          title={t(settings.add)}
          groups={choices}
          manage={settings.manage}
          onClose={() => {
            setAdding(false);
          }}
          onApply={(id) => {
            onChange([...value, id]);
            setAdding(false);
          }}
        />
      ) : null}
    </section>
  );
}
