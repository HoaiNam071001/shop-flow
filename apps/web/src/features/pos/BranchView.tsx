import { useState, type ReactNode } from 'react';

import { t } from '@/i18n';
import { useBranches } from '@/lib/branches';

import { Floor } from './Floor';
import { Serve } from './Serve';
import { type Access } from './data';

type BranchViewProps = {
  access: Access;
  serving: boolean;
  /** The branch picked on the workspace screen, shown first. */
  branchId?: string;
};

export function BranchView({ access, serving, branchId }: BranchViewProps): ReactNode {
  const View = serving ? Serve : Floor;
  const [selected, pick] = useState(branchId ?? '');
  const branches = useBranches(access);
  if (branches.isPending) {
    return t('loading');
  }
  if (branches.isError) {
    return <p role="alert">{t('auth.error.generic')}</p>;
  }
  const list = branches.data;
  const branch = list.find((b) => b.id === selected) ?? list[0];
  if (!branch) {
    return <p>{t('noBranch')}</p>;
  }
  return (
    <>
      <div className="pos-row">
        <h2>{t(serving ? 'serve' : 'tables')}</h2>
        {list.length > 1 && (
          <select
            aria-label={t('branch')}
            value={branch.id}
            onChange={(e) => {
              pick(e.target.value);
            }}
          >
            {list.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <View key={branch.id} branchId={branch.id} access={access} />
    </>
  );
}
