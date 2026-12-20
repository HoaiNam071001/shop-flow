import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { Icon } from '@/components/Icon/Icon';
import { cx } from '@/lib/cx';

export type DropdownOption = { label: string; value: string; disabled?: boolean };

export type DropdownManage = { href: string; label: string };

export type DropdownProps = {
  /** Names the control. Shown above it unless `hideLabel` is set. */
  label: string;
  hideLabel?: boolean;
  /** Settings action in the list and beside a visible label. Opens in a new tab. */
  manage?: DropdownManage;
  onBlur?: () => void;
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
function neighbor(indexes: number[], from: number, step: 1 | -1): number {
  const position = indexes.indexOf(from);
  const start = step === 1 ? 0 : indexes.length - 1;
  const next = position === -1 ? start : position + step;
  return indexes[(next + indexes.length) % indexes.length] ?? from;
}

type KeyboardState = {
  open: boolean;
  active: number;
  indexes: number[];
  show: (button: HTMLElement) => void;
  choose: (index: number) => void;
  setActive: (index: number) => void;
  setOpen: (open: boolean) => void;
};

function handleDropdownKey(event: KeyboardEvent<HTMLButtonElement>, state: KeyboardState): void {
  const { open, active, indexes, show, choose, setActive, setOpen } = state;
  const moves: Record<string, () => number> = {
    ArrowDown: () => neighbor(indexes, active, 1),
    ArrowUp: () => neighbor(indexes, active, -1),
    Home: () => indexes[0] ?? active,
    End: () => indexes.at(-1) ?? active,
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
}

function useDropdown({ options, value, onChange, manage }: DropdownProps) {
  const indexes = enabledIndexes(options);
  if (manage) {
    indexes.push(options.length);
  }
  const selected = options.findIndex((option) => option.value === value);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(selected);
  const [anchor, setAnchor] = useState<DOMRect>();
  const show = (button: HTMLElement): void => {
    setAnchor(button.getBoundingClientRect());
    setActive(selected === -1 ? (indexes[0] ?? -1) : selected);
    setOpen(true);
  };
  const choose = (index: number): void => {
    if (manage && index === options.length) {
      window.open(manage.href, '_blank', 'noopener,noreferrer');
      setOpen(false);
      return;
    }
    const option = options[index];
    if (option && !option.disabled) {
      onChange(option.value);
      setOpen(false);
    }
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    handleDropdownKey(event, { open, active, indexes, setActive, setOpen, show, choose });
  };
  return { selected, open, active, anchor, setActive, setOpen, show, choose, onKeyDown };
}

type OptionListProps = {
  id: string;
  options: readonly DropdownOption[];
  state: ReturnType<typeof useDropdown>;
  manage?: DropdownManage;
};

function manageOption(
  id: string,
  index: number,
  state: OptionListProps['state'],
  manage: DropdownManage,
): ReactNode {
  return (
    <li
      id={`${id}-${String(index)}`}
      role="option"
      aria-selected={false}
      className={cx('sf-dropdown-option sf-dropdown-manage', state.active === index && 'is-active')}
      onMouseEnter={() => {
        state.setActive(index);
      }}
      onMouseDown={(event) => {
        event.preventDefault();
      }}
      onClick={() => {
        state.choose(index);
      }}
    >
      {manage.label}
    </li>
  );
}

function OptionList({ id, options, state, manage }: OptionListProps): ReactNode {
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
      {manage ? manageOption(id, options.length, state, manage) : null}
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

function dropdownHeading(id: string, { label, hideLabel, manage }: DropdownProps): ReactNode {
  return (
    <div className="sf-dropdown-heading">
      <span id={`${id}-label`} className={cx('sf-label', hideLabel && 'sf-visually-hidden')}>
        {label}
      </span>
      {!hideLabel && manage ? (
        <a
          className="sf-dropdown-settings"
          href={manage.href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {manage.label}
        </a>
      ) : null}
    </div>
  );
}

/**
 * A select drawn by the design system instead of the browser: a button that opens a list of
 * options. Keyboard: arrows move, Enter or Space picks, Escape closes, Tab leaves.
 */
export function Dropdown(props: DropdownProps): ReactNode {
  const { options, hint, error, disabled, placeholder, className, manage, onBlur } = props;
  const id = useId();
  const state = useDropdown(props);
  const message = error ?? hint;
  return (
    <div className={cx('sf-field', className)}>
      {dropdownHeading(id, props)}
      <div
        className="sf-dropdown"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            state.setOpen(false);
            onBlur?.();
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
        {state.open ? <OptionList id={id} options={options} state={state} manage={manage} /> : null}
      </div>
      {message ? (
        <span id={`${id}-message`} className={error ? 'sf-error' : 'sf-hint'}>
          {message}
        </span>
      ) : null}
    </div>
  );
}
