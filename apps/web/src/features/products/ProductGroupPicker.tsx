import { zodResolver } from '@hookform/resolvers/zod';
import { Modal, type DropdownManage } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { FormDropdown } from '@/components/FormDropdown';
import { t } from '@/i18n';

import { ProductDialogActions } from './ProductDialogActions';
import styles from './product-dialog.module.css';
import editorStyles from './product-editor.module.css';

type Props = {
  title: string;
  groups: readonly { id: string; name: string }[];
  manage: DropdownManage;
  onClose: () => void;
  onApply: (id: string) => void;
};

const formSchema = z.object({ id: z.string().uuid() });

export function ProductGroupPicker({ title, groups, manage, onClose, onApply }: Props): ReactNode {
  const id = useId();
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: { id: groups[0]?.id ?? '' },
  });
  return createPortal(
    <Modal
      open
      className={styles.dialog}
      title={title}
      onClose={onClose}
      closeLabel={t('close')}
      footer={
        <ProductDialogActions formId={id} onClose={onClose} submitLabel={t('products.addGroup')} />
      }
    >
      <form
        id={id}
        className={editorStyles.fields}
        onSubmit={(event) => {
          event.stopPropagation();
          void form.handleSubmit((value) => {
            onApply(value.id);
          })(event);
        }}
      >
        <FormDropdown
          control={form.control}
          name="id"
          label={t('products.group')}
          manage={manage}
          options={groups.map((group) => ({ value: group.id, label: group.name }))}
        />
      </form>
    </Modal>,
    document.body,
  );
}
