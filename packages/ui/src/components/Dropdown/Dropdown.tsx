import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { Icon } from '@/components/Icon/Icon';
import { cx } from '@/lib/cx';

export type DropdownOption = { label: string; value: string; disabled?: boolean };

export type DropdownProps = {
  /** Names the control. Shown above it unless `hideLabel` is set. */
  label: string;
  hideLabel?: boolean;
  options: readonly DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  disabled?: boolean;
  /** Text of the button when `value` matches no option. */
  placeholder?: string;
  className?: string;
};

/** Space between the button and its list, in pixels. */
const LIST_GAP = 4;

const enabledIndexes = (options: readonly DropdownOption[]): number[] =>
  options.flatMap((option, index) => (option.disabled ? [] : [index]));

/** The enabled option `step` places after `from`, wrapping around. */
function neighbor(options: readonly DropdownOption[], from: number, step: 1 | -1): number {
  const indexes = enabledIndexes(options);
  const position = indexes.indexOf(from);
  const start = step === 1 ? 0 : indexes.length - 1;
  const next = position === -1 ? start : position + step;
  return indexes[(next + indexes.length) % indexes.length] ?? from;
}

function useDropdown({ options, value, onChange }: DropdownProps) {
  const selected = options.findIndex((option) => option.value === value);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(selected);
  const [anchor, setAnchor] = useState<DOMRect>();
  const show = (button: HTMLElement): void => {
    setAnchor(button.getBoundingClientRect());
    setActive(selected === -1 ? (enabledIndexes(options)[0] ?? -1) : selected);
    setOpen(true);
  };
  const choose = (index: number): void => {
    const option = options[index];
    if (option && !option.disabled) {
      onChange(option.value);
      setOpen(false);
    }
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    const moves: Record<string, () => number> = {
      ArrowDown: () => neighbor(options, active, 1),
      ArrowUp: () => neighbor(options, active, -1),
      Home: () => enabledIndexes(options)[0] ?? active,
      End: () => enabledIndexes(options).at(-1) ?? active,
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      if (open) {
        setActive(move());
      } else {
        show(event.currentTarget);
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (open) {
        choose(active);
      } else {
        show(event.currentTarget);
      }
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    }
  };
  return { selected, open, active, anchor, setActive, setOpen, show, choose, onKeyDown };
}

type OptionListProps = {
  id: string;
  options: readonly DropdownOption[];
  state: ReturnType<typeof useDropdown>;
};

function OptionList({ id, options, state }: OptionListProps): ReactNode {
  const { selected, active, anchor } = state;
  // Drawn on the page, not inside the dropdown, so a scrolling dialog body cannot clip it.
  return createPortal(
    <ul
      className="sf-dropdown-list"
      role="listbox"
      id={`${id}-list`}
      aria-labelledby={`${id}-label`}
      style={{ top: (anchor?.bottom ?? 0) + LIST_GAP, left: anchor?.left, width: anchor?.width }}
    >
      {options.map((option, index) => (
        <li
          key={option.value}
          id={`${id}-${String(index)}`}
          role="option"
          aria-selected={index === selected}
          aria-disabled={option.disabled}
          className={cx(
            'sf-dropdown-option',
            index === active && 'is-active',
            index === selected && 'is-selected',
          )}
          onMouseEnter={() => {
            if (!option.disabled) {
              state.setActive(index);
            }
          }}
          onMouseDown={(event) => {
            // Keep focus on the button so onBlur does not close the list before the click.
            event.preventDefault();
          }}
          onClick={() => {
            state.choose(index);
          }}
        >
          <span className="sf-dropdown-label">{option.label}</span>
          {index === selected ? <Icon name="check" /> : null}
        </li>
      ))}
    </ul>,
    document.body,
  );
}

type ButtonProps = {
  id: string;
  /** What the button shows: the chosen label or the placeholder. */
  text: string;
  invalid: boolean;
  described: boolean;
  disabled?: boolean;
  state: ReturnType<typeof useDropdown>;
};

function DropdownButton({ id, text, invalid, described, disabled, state }: ButtonProps): ReactNode {
  const { open, active } = state;
  return (
    <button
      type="button"
      role="combobox"
      className={cx('sf-control sf-dropdown-button', invalid && 'is-invalid')}
      aria-labelledby={`${id}-label ${id}-value`}
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={open ? `${id}-list` : undefined}
      aria-activedescendant={open ? `${id}-${String(active)}` : undefined}
      aria-invalid={invalid ? true : undefined}
      aria-describedby={described ? `${id}-message` : undefined}
      disabled={disabled}
      onClick={(event) => {
        if (open) {
          state.setOpen(false);
        } else {
          state.show(event.currentTarget);
        }
      }}
      onKeyDown={state.onKeyDown}
    >
      <span id={`${id}-value`} className="sf-dropdown-value">
        {text}
      </span>
      <Icon name="chevron-down" className="sf-chev" />
    </button>
  );
}

/**
 * A select drawn by the design system instead of the browser: a button that opens a list of
 * options. Keyboard: arrows move, Enter or Space picks, Escape closes, Tab leaves.
 */
export function Dropdown(props: DropdownProps): ReactNode {
  const { label, hideLabel, options, hint, error, disabled, placeholder, className } = props;
  const id = useId();
  const state = useDropdown(props);
  const message = error ?? hint;
  return (
    <div className={cx('sf-field', className)}>
      <span id={`${id}-label`} className={cx('sf-label', hideLabel && 'sf-visually-hidden')}>
        {label}
      </span>
      <div
        className="sf-dropdown"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            state.setOpen(false);
          }
        }}
      >
        <DropdownButton
          id={id}
          text={options[state.selected]?.label ?? placeholder ?? ''}
          invalid={error !== undefined}
          described={message !== undefined}
          disabled={disabled}
          state={state}
        />
        {state.open ? <OptionList id={id} options={options} state={state} /> : null}
      </div>
      {message ? (
        <span id={`${id}-message`} className={error ? 'sf-error' : 'sf-hint'}>
          {message}
        </span>
      ) : null}
    </div>
  );
}
