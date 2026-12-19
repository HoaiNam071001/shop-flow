import { zodResolver } from '@hookform/resolvers/zod';
import { type Role } from '@shopflow/contracts';
import { Alert, Button, Dropdown, Modal, TextField } from '@shopflow/ui';
import { useId, useState, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { t, tf } from '@/i18n';

import { roleFormSchema, type RoleForm } from './role-form';
import { roleConflictOf, useRoleWrite, type RoleWrite } from './roles-api';
import styles from './roles.module.css';

type RoleDialogProps = {
  token: string;
  roles: readonly Role[];
  /** Undefined: a new role. */
  role?: Role;
  onClose: () => void;
  onSaved: (message: string) => void;
  onDelete: (role: Role) => void;
};

type Problem = { name?: string; form?: string };

function problemOf(error: unknown): Problem {
  return roleConflictOf(error)?.reason === 'name_taken'
    ? { name: t('roles.nameTaken') }
    : { form: t('roles.saveError') };
}

function useRoleDialog({ token, role, onSaved }: RoleDialogProps) {
  const write = useRoleWrite(token);
  const [problem, setProblem] = useState<Problem>({});
  const form = useForm<RoleForm>({
    resolver: zodResolver(roleFormSchema),
    defaultValues: { name: role?.name ?? '', copyFrom: '' },
    mode: 'onBlur',
  });
  const submit = form.handleSubmit((values) => {
    if (write.isPending) {
      return;
    }
    setProblem({});
    const request: RoleWrite = role
      ? { kind: 'update', id: role.id, input: { name: values.name } }
      : {
          kind: 'create',
          input: { name: values.name, copyFromRoleId: values.copyFrom || null },
        };
    write.mutate(request, {
      onSuccess: () => {
        onSaved(role ? t('roles.renamed') : tf('roles.created', { name: values.name }));
      },
      onError: (error) => {
        setProblem(problemOf(error));
      },
    });
  });
  return { form, problem, pending: write.isPending, submit };
}

type FooterProps = {
  role?: Role;
  formId: string;
  pending: boolean;
  onClose: () => void;
  onDelete: (role: Role) => void;
};

function Footer({ role, formId, pending, onClose, onDelete }: FooterProps): ReactNode {
  return (
    <div className={styles.foot}>
      {role ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => {
            onDelete(role);
          }}
        >
          {t('roles.delete')}
        </Button>
      ) : null}
      <span className={styles.spacer} />
      <Button type="button" size="sm" variant="secondary" onClick={onClose}>
        {t('roles.cancel')}
      </Button>
      <Button type="submit" form={formId} size="sm" loading={pending} disabled={pending}>
        {t('roles.save')}
      </Button>
    </div>
  );
}

type FieldsProps = {
  form: ReturnType<typeof useRoleDialog>['form'];
  roles: readonly Role[];
  role?: Role;
  nameProblem?: string;
};

function Fields({ form, roles, role, nameProblem }: FieldsProps): ReactNode {
  const { errors } = form.formState;
  return (
    <>
      <TextField
        label={t('roles.field.name')}
        autoComplete="off"
        maxLength={60}
        error={nameProblem ?? (errors.name ? t('roles.nameRequired') : undefined)}
        {...form.register('name')}
      />
      {role ? null : (
        <Controller
          control={form.control}
          name="copyFrom"
          render={({ field }) => (
            <Dropdown
              label={t('roles.field.copy')}
              hint={t('roles.copyHint')}
              value={field.value}
              onChange={field.onChange}
              options={[
                { value: '', label: t('roles.copyNone') },
                ...roles.map((item) => ({ value: item.id, label: item.name })),
              ]}
            />
          )}
        />
      )}
    </>
  );
}

/** Create a role (optionally from a copy) or rename a custom one. */
export function RoleDialog(props: RoleDialogProps): ReactNode {
  const { role, roles, onClose, onDelete } = props;
  const formId = useId();
  const { form, problem, pending, submit } = useRoleDialog(props);
  return (
    <Modal
      open
      title={role ? tf('roles.editTitle', { name: role.name }) : t('roles.createTitle')}
      closeLabel={t('close')}
      onClose={onClose}
      footer={
        <Footer
          role={role}
          formId={formId}
          pending={pending}
          onClose={onClose}
          onDelete={onDelete}
        />
      }
    >
      <form
        id={formId}
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          void submit(event);
        }}
      >
        {problem.form ? <Alert tone="danger">{problem.form}</Alert> : null}
        <Fields form={form} roles={roles} role={role} nameProblem={problem.name} />
      </form>
    </Modal>
  );
}
