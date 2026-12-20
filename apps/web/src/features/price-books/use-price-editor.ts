import { zodResolver } from '@hookform/resolvers/zod';
import type { PriceBookDetail, PriceLine } from '@shopflow/contracts';
import { useState, type SubmitEvent } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';

import { ROUTES } from '@/app/routes';
import { t, tf } from '@/i18n';
import { useRouteLeave, type RouteLeave } from '@/lib/use-route-leave';

import { priceInputId } from './PriceLineInput';
import type { PriceLineDialog } from './PriceLineSection';
import { canEditBook, type PriceBookAccess } from './price-book-access';
import { bookDefaults, bookForm, type BookFields, type BookFormOutput } from './price-book-form';
import { parsePrice, toPriceDraft } from './price-lines';
import { usePriceBookSave } from './use-price-book-save';
import { usePriceLines, type LinesState } from './use-price-lines';

export type EditorProps = {
  route: string;
  access: PriceBookAccess;
  book?: PriceBookDetail;
  notify: (text: string) => void;
};
type EditorState = {
  form: UseFormReturn<BookFields, unknown, BookFormOutput>;
  lines: LinesState;
  leave: RouteLeave;
  writable: boolean;
  busy: boolean;
  dirty: boolean;
  dialog?: PriceLineDialog;
  setDialog: (dialog?: PriceLineDialog) => void;
  done: (updates?: PriceLine[]) => void;
  submit: (event: SubmitEvent<HTMLFormElement>) => void;
  failed: boolean;
  failedLine?: string;
};

function defaultBranch(access: PriceBookAccess): string | null {
  if (access.writeBranches === undefined) {
    return null;
  }
  return access.writeBranches.includes(access.currentBranch)
    ? access.currentBranch
    : (access.writeBranches[0] ?? null);
}

function validatedDraft(fields: BookFormOutput, lines: LinesState, enabled: boolean) {
  if (!enabled) {
    return null;
  }
  const draft = toPriceDraft(fields, lines.baseline, lines.lines);
  const invalid = draft ? undefined : lines.lines.find(({ value }) => parsePrice(value) === null);
  if (invalid) {
    document.getElementById(priceInputId(invalid.variantId))?.focus();
  }
  return draft;
}

function useBookForm(book: EditorProps['book'], branch: string | null): EditorState['form'] {
  return useForm<BookFields, unknown, BookFormOutput>({
    resolver: zodResolver(bookForm),
    mode: 'onBlur',
    defaultValues: bookDefaults(book, branch),
  });
}

export function usePriceEditor({ route, access, book, notify }: EditorProps): EditorState {
  const branch = defaultBranch(access);
  const form = useBookForm(book, branch);
  const lines = usePriceLines(book?.items ?? []);
  const [dialog, setDialog] = useState<PriceLineDialog>();
  const write = usePriceBookSave(access, book?.id);
  const writable = canEditBook(access, book ? book.branchId : branch);
  const busy = write.isPending || form.formState.isSubmitting;
  const dirty = form.formState.isDirty || lines.dirty;
  const leave = useRouteLeave(route, dirty, busy);
  const save = form.handleSubmit((fields) => {
    const draft = validatedDraft(fields, lines, writable && !write.isPending);
    if (draft) {
      write.mutate(draft, {
        onSuccess: (saved) => {
          form.reset(bookDefaults(saved, branch));
          lines.reset();
          notify(t('prices.saved'));
          if (!book) {
            leave.leave(ROUTES.priceBook(saved.id));
          }
        },
      });
    }
  });
  function done(updates?: PriceLine[]): void {
    setDialog(undefined);
    if (updates) {
      lines.apply(updates);
      notify(tf('prices.applied', { count: updates.length }));
    }
  }
  return {
    form,
    lines,
    leave,
    writable,
    busy,
    dirty,
    dialog,
    setDialog,
    done,
    submit: (event) => {
      void save(event);
    },
    failed: write.isError,
    failedLine: write.isError ? write.variables.upserts[0]?.variantId : undefined,
  };
}
