import { Switch } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';

import styles from '@/features/branches/branches.module.css';

type Props = {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  onBlur: () => void;
};

export function BranchFlowSwitch({ hint, ...props }: Props): ReactNode {
  const hintId = useId();
  return (
    <div>
      <Switch {...props} aria-describedby={hintId} />
      <span id={hintId} className={styles.hint}>
        {hint}
      </span>
    </div>
  );
}
