import { formatMoney } from '@shopflow/utils';
import type { KeyboardEvent, ReactNode } from 'react';

import { Button } from '@/components/Button/Button';
import { IconButton } from '@/components/IconButton/IconButton';

const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0'];

/** What the cashier entered: digits to append, one backspace, or a quick amount to use as is. */
export type KeypadInput =
  { type: 'digits'; digits: string } | { type: 'backspace' } | { type: 'amount'; amount: number };

export type NumericKeypadProps = {
  label: string;
  backspaceLabel: string;
  digitLabel: (digits: string) => string;
  quick?: readonly number[];
  onInput?: (input: KeypadInput) => void;
  /** By default Enter activates the focused key. Supply this to confirm an amount. */
  onEnter?: () => void;
};

function isShortcut(event: KeyboardEvent): boolean {
  return event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing;
}

function handleKey(event: KeyboardEvent, { onInput, onEnter }: NumericKeypadProps): void {
  if (isShortcut(event)) {
    return;
  }
  if (event.key === 'Enter' && onEnter) {
    event.preventDefault();
    if (event.repeat) {
      return;
    }
    onEnter();
    return;
  }
  if (event.key === 'Backspace') {
    event.preventDefault();
    onInput?.({ type: 'backspace' });
  } else if (digits.includes(event.key)) {
    event.preventDefault();
    onInput?.({ type: 'digits', digits: event.key });
  }
}

export function NumericKeypad(props: NumericKeypadProps): ReactNode {
  const { label, backspaceLabel, digitLabel, quick, onInput } = props;
  const amounts = Array.from(new Set(quick));
  function keyDown(event: KeyboardEvent): void {
    handleKey(event, props);
  }
  return (
    <div role="group" aria-label={label} className="sf-keypad" onKeyDown={keyDown}>
      {amounts.length > 0 ? (
        <div className="sf-keypad-grid">
          {amounts.map((value) => (
            <Button
              key={value}
              className="sf-key sf-key-quick"
              onClick={() => {
                onInput?.({ type: 'amount', amount: value });
              }}
            >
              {formatMoney(value)}
            </Button>
          ))}
        </div>
      ) : null}
      <div className="sf-keypad-grid">
        {digits.map((key) => (
          <Button
            key={key}
            className="sf-key"
            aria-label={digitLabel(key)}
            onClick={() => {
              onInput?.({ type: 'digits', digits: key });
            }}
          >
            {key}
          </Button>
        ))}
        <IconButton
          size="lg"
          icon="chevron-left"
          className="sf-key"
          label={backspaceLabel}
          onClick={() => {
            onInput?.({ type: 'backspace' });
          }}
        />
      </div>
    </div>
  );
}
