import { Icon, type IconProps } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { cx } from '@/lib/cx';

import styles from './workspace.module.css';

/** Matches the `--size-icon-lg` token; Icon takes a number. */
const ICON_LG = 22;

export type Choice = { value: string; label: string; icon?: IconProps['name'] };

type ChoiceCardsProps = {
  name: string;
  choices: readonly Choice[];
  value: string | undefined;
  onChange: (value: string) => void;
  /** Cards with an icon stack it above the label. */
  tall?: boolean;
};

/** Radio buttons drawn as cards. Native radios, so arrow keys and screen readers just work. */
export function ChoiceCards({ name, choices, value, onChange, tall }: ChoiceCardsProps): ReactNode {
  return (
    <div className={styles.choices}>
      {choices.map((choice) => (
        <label key={choice.value} className={cx(styles.choice, tall === true && styles.tall)}>
          <input
            type="radio"
            name={name}
            value={choice.value}
            checked={choice.value === value}
            onChange={() => {
              onChange(choice.value);
            }}
          />
          {choice.icon ? <Icon name={choice.icon} size={ICON_LG} /> : null}
          {choice.label}
        </label>
      ))}
    </div>
  );
}
