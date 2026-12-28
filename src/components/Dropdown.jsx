import { useEffect, useId, useRef, useState } from 'react';

// A select whose list we draw ourselves, so it matches the app and stays the
// width of its field (the browser's own list can spread past the card).
// Keyboard: ↓/↑/Enter/Space open it; ↓/↑/Home/End move; Enter/Space pick;
// Esc closes; Tab closes and moves on. Clicking outside closes it.
//   options: [{ value, label, note? }]: `note` is a small tag after the label.
//   labelId: the id of the visible label element, for screen readers.
export default function Dropdown({ id, labelId, ariaLabel, value, options, onChange, disabled = false, placeholder = 'Choose…' }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const buttonRef = useRef(null);
  const listId = useId();

  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = options[selectedIndex];

  // Close on a click anywhere else.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  // Keep the highlighted option in view while moving with the keyboard.
  useEffect(() => {
    if (!open) return;
    listRef.current?.focus();
    listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  // Disabled while open (e.g. a save started): close it.
  if (disabled && open) setOpen(false);

  const openList = () => {
    if (disabled || options.length === 0) return;
    setActive(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  };

  const close = (focusButton = true) => {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  };

  const pick = (index) => {
    const option = options[index];
    close();
    if (option && option.value !== value) onChange(option.value);
  };

  const onButtonKeyDown = (e) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      openList();
    }
  };

  const onListKeyDown = (e) => {
    const last = options.length - 1;
    const moves = {
      ArrowDown: Math.min(active + 1, last),
      ArrowUp: Math.max(active - 1, 0),
      Home: 0,
      End: last,
    };
    if (e.key in moves) {
      e.preventDefault();
      setActive(moves[e.key]);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pick(active);
    } else if (e.key === 'Escape') {
      // Stop here, so an open dialog behind doesn't close too.
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === 'Tab') {
      close(false);
    }
  };

  return (
    <div className={`dropdown${open ? ' is-open' : ''}`} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        id={id}
        className="dropdown-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-labelledby={labelId ? `${labelId} ${id}` : undefined}
        aria-label={labelId ? undefined : ariaLabel}
        disabled={disabled}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onButtonKeyDown}
      >
        <span className={`dropdown-value${selected ? '' : ' is-placeholder'}`}>
          {selected ? selected.label : placeholder}
          {selected?.note && <span className="dropdown-note">{selected.note}</span>}
        </span>
        <svg className="dropdown-chevron" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          className="dropdown-list"
          role="listbox"
          tabIndex={-1}
          aria-labelledby={labelId}
          aria-label={labelId ? undefined : ariaLabel}
          aria-activedescendant={`${listId}-${active}`}
          onKeyDown={onListKeyDown}
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={option.value === value}
              className={`dropdown-option${index === active ? ' is-active' : ''}${option.value === value ? ' is-selected' : ''}`}
              onMouseEnter={() => setActive(index)}
              onMouseDown={(e) => e.preventDefault()} // keep focus in the list
              onClick={() => pick(index)}
            >
              <span>
                {option.label}
                {option.note && <span className="dropdown-note">{option.note}</span>}
              </span>
              {option.value === value && (
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                  <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
