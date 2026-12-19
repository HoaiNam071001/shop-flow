import { zodResolver } from '@hookform/resolvers/zod';
import { STAFF_PASSWORD_MIN_LENGTH, type Staff } from '@shopflow/contracts';
import { Alert, Button, Modal, TextField } from '@shopflow/ui';
import { useId, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { t, tf } from '@/i18n';

import { useStaffWrite } from './staff-api';

const schema = z.object({ password: z.string().min(STAFF_PASSWORD_MIN_LENGTH) });
type Form = z.infer<typeof schema>;

type ResetPasswordDialogProps = {
  token: string;
  staff: Staff;
  onClose: () => void;
  onDone: (message: string) => void;
};

function useReset({ token, staff, onDone }: ResetPasswordDialogProps) {
  const write = useStaffWrite(token);
  const [failed, setFailed] = useState(false);
  const form = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { password: '' },
    mode: 'onBlur',
  });
  const submit = form.handleSubmit((values) => {
    if (write.isPending) {
      return;
    }
    setFailed(false);
    write.mutate(
      { kind: 'reset', id: staff.id, input: values },
      {
        onSuccess: () => {
          onDone(tf('staff.resetDone', { name: staff.name }));
        },
        onError: () => {
          setFailed(true);
        },
      },
    );
  });
  return { form, submit, failed, pending: write.isPending };
}

/** An admin types a new password; the account is signed out everywhere. */
export function ResetPasswordDialog(props: ResetPasswordDialogProps): ReactNode {
  const { staff, onClose } = props;
  const formId = useId();
  const { form, submit, failed, pending } = useReset(props);
  return (
    <Modal
      open
      title={tf('staff.resetTitle', { name: staff.name })}
      closeLabel={t('close')}
      onClose={onClose}
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={onClose}>
            {t('staff.cancel')}
          </Button>
          <Button type="submit" form={formId} size="sm" loading={pending} disabled={pending}>
            {t('staff.resetPassword')}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={(event) => {
          void submit(event);
        }}
      >
        {failed ? <Alert tone="danger">{t('staff.saveError')}</Alert> : null}
        <TextField
          type="password"
          label={t('staff.field.newPassword')}
          hint={t('staff.resetHint')}
          autoComplete="new-password"
          error={form.formState.errors.password ? t('staff.passwordShort') : undefined}
          {...form.register('password')}
        />
      </form>
    </Modal>
  );
}
