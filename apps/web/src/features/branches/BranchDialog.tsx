import { type BranchDetail } from '@shopflow/contracts';
import { Alert, Button, Modal } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';
import { FormProvider } from 'react-hook-form';

import { OrderFlowFields } from '@/features/branches/OrderFlowFields';
import { t, tf } from '@/i18n';

import { BranchFields } from './BranchFields';
import { OpeningHoursFields } from './OpeningHoursFields';
import styles from './branches.module.css';
import { useBranchDialog, type BranchDialogState } from './use-branch-dialog';

type BranchDialogProps = {
  token: string;
  /** Undefined: a new branch. */
  branch?: BranchDetail;
  /** Whether the caller may stop and restart branches (organization-wide `branch.manage`). */
  canLifecycle: boolean;
  onClose: () => void;
  onSaved: (message: string) => void;
  onStop: (branch: BranchDetail) => void;
};

type FooterProps = BranchDialogProps & { formId: string; dialog: BranchDialogState };

function Footer({ branch, canLifecycle, onClose, onStop, formId, dialog }: FooterProps): ReactNode {
  return (
    <div className={styles.foot}>
      {branch && canLifecycle ? (
        <Button
          type="button"
          size="sm"
          variant={branch.isActive ? 'ghost' : 'secondary'}
          disabled={dialog.pending}
          onClick={() => {
            if (branch.isActive) {
              onStop(branch);
            } else {
              dialog.activate();
            }
          }}
        >
          {t(branch.isActive ? 'branches.deactivate' : 'branches.activate')}
        </Button>
      ) : null}
      <span className={styles.spacer} />
      <Button type="button" size="sm" variant="secondary" onClick={onClose}>
        {t('branches.cancel')}
      </Button>
      <Button
        type="submit"
        form={formId}
        size="sm"
        loading={dialog.pending}
        disabled={dialog.pending}
      >
        {t('branches.save')}
      </Button>
    </div>
  );
}

/** Add or edit one branch in a centered modal (mock a50-branches.html). */
export function BranchDialog(props: BranchDialogProps): ReactNode {
  const { branch } = props;
  const formId = useId();
  const dialog = useBranchDialog(props);
  return (
    <Modal
      open
      size="lg"
      title={branch ? tf('branches.editTitle', { name: branch.name }) : t('branches.createTitle')}
      closeLabel={t('close')}
      onClose={props.onClose}
      footer={<Footer {...props} formId={formId} dialog={dialog} />}
    >
      <FormProvider {...dialog.form}>
        <form id={formId} className={styles.form} noValidate onSubmit={dialog.submit}>
          {branch && !branch.isActive ? (
            <Alert tone="warning">{t('branches.offNote')}</Alert>
          ) : null}
          {dialog.problem.form ? <Alert tone="danger">{dialog.problem.form}</Alert> : null}
          <BranchFields branch={branch} codeError={dialog.problem.code} />
          <OrderFlowFields branch={branch} />
          <OpeningHoursFields />
        </form>
      </FormProvider>
    </Modal>
  );
}
