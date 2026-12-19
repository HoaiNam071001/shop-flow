import { type Branch, type Role, type Staff } from '@shopflow/contracts';
import { Alert, Button, Modal, TextField } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';
import { FormProvider, useFormContext } from 'react-hook-form';

import { t, tf } from '@/i18n';

import { GrantRows } from './GrantRows';
import { type StaffFormInput } from './staff-form';
import styles from './staff.module.css';
import { useStaffDialog, type StaffDialogState } from './use-staff-dialog';

type StaffDialogProps = {
  token: string;
  /** The signed-in user: they cannot lock themselves. */
  userId: string;
  roles: readonly Role[];
  branches: readonly Branch[];
  /** Undefined: a new account. */
  staff?: Staff;
  onClose: () => void;
  onSaved: (message: string) => void;
  onLock: (staff: Staff) => void;
  onUnlock: (staff: Staff) => void;
  onReset: (staff: Staff) => void;
};

type FooterProps = StaffDialogProps & { formId: string; dialog: StaffDialogState };

function LifecycleButtons({ staff, ...props }: FooterProps & { staff: Staff }): ReactNode {
  const { userId } = props;
  const pending = props.dialog.pending;
  const self = staff.id === userId;
  const active = staff.status === 'active';
  return (
    <>
      <Button
        type="button"
        size="sm"
        variant={active ? 'ghost' : 'secondary'}
        disabled={pending || (self && active)}
        title={self ? t('staff.selfLock') : undefined}
        onClick={() => {
          (active ? props.onLock : props.onUnlock)(staff);
        }}
      >
        {t(active ? 'staff.lock' : 'staff.unlock')}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        onClick={() => {
          props.onReset(staff);
        }}
      >
        {t('staff.resetPassword')}
      </Button>
    </>
  );
}

function Footer(props: FooterProps): ReactNode {
  const { staff, formId, dialog, onClose } = props;
  return (
    <div className={styles.foot}>
      {staff ? <LifecycleButtons {...props} staff={staff} /> : null}
      <span className={styles.spacer} />
      <Button type="button" size="sm" variant="secondary" onClick={onClose}>
        {t('staff.cancel')}
      </Button>
      <Button
        type="submit"
        form={formId}
        size="sm"
        loading={dialog.pending}
        disabled={dialog.pending}
      >
        {t('staff.save')}
      </Button>
    </div>
  );
}

function AccountFields({ staff, emailError }: { staff?: Staff; emailError?: string }): ReactNode {
  const { register, formState } = useFormContext<StaffFormInput>();
  const { errors } = formState;
  return (
    <fieldset className={styles.fieldset}>
      <legend>{t('staff.section.account')}</legend>
      <TextField
        label={t('staff.field.name')}
        autoComplete="off"
        error={errors.name ? t('staff.nameRequired') : undefined}
        {...register('name')}
      />
      <TextField
        type="email"
        label={t('staff.field.email')}
        autoComplete="off"
        readOnly={staff !== undefined}
        error={emailError ?? (errors.email ? t('staff.emailInvalid') : undefined)}
        {...register('email')}
      />
      {staff ? null : (
        <TextField
          type="password"
          label={t('staff.field.password')}
          hint={t('staff.passwordHint')}
          autoComplete="new-password"
          error={errors.password ? t('staff.passwordShort') : undefined}
          {...register('password')}
        />
      )}
    </fieldset>
  );
}

/** Add or edit one account in a centered modal (mock a40-staff.html). */
export function StaffDialog(props: StaffDialogProps): ReactNode {
  const { staff, roles, branches, onClose } = props;
  const formId = useId();
  const dialog = useStaffDialog(props);
  const { errors } = dialog.form.formState;
  return (
    <Modal
      open
      size="lg"
      title={staff ? tf('staff.editTitle', { name: staff.name }) : t('staff.createTitle')}
      closeLabel={t('close')}
      onClose={onClose}
      footer={<Footer {...props} formId={formId} dialog={dialog} />}
    >
      <FormProvider {...dialog.form}>
        <form id={formId} className={styles.form} noValidate onSubmit={dialog.submit}>
          {staff?.status === 'locked' ? (
            <Alert tone="warning">{t('staff.lockedNote')}</Alert>
          ) : null}
          {dialog.problem.form ? <Alert tone="danger">{dialog.problem.form}</Alert> : null}
          <AccountFields staff={staff} emailError={dialog.problem.email} />
          <GrantRows roles={roles} branches={branches} duplicate={errors.grants !== undefined} />
        </form>
      </FormProvider>
    </Modal>
  );
}
