import { useEffect, useLayoutEffect, useRef } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// The shell every dialog uses: dark backdrop, a box, and keyboard behaviour.
//   - Esc closes it (unless `busy`, i.e. a save is in flight).
//   - Tab / Shift+Tab stay inside the box; focus starts on the first field
//     and goes back to whatever was focused before when it closes.
//   - Clicking the backdrop closes it only when nothing has been typed
//     (`dirty` false), so a stray click can't throw away a half-filled form.
// `as="form"` with `onSubmit` makes Enter submit.
export default function Modal({ title, onClose, busy = false, dirty = false, as: Tag = 'div', onSubmit, children }) {
  const boxRef = useRef(null);
  // Kept in refs so the keyboard listener below never goes stale.
  const state = useRef({ busy, onClose });
  useLayoutEffect(() => {
    state.current = { busy, onClose };
  });

  useEffect(() => {
    const previous = document.activeElement;
    const box = boxRef.current;
    const first = box?.querySelector('input, textarea, select') || box?.querySelector(FOCUSABLE);
    first?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !state.current.busy) {
        e.stopPropagation();
        state.current.onClose();
        return;
      }
      if (e.key !== 'Tab' || !box) return;
      const items = [...box.querySelectorAll(FOCUSABLE)];
      if (items.length === 0) return;
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstItem) {
        e.preventDefault();
        lastItem.focus();
      } else if (!e.shiftKey && document.activeElement === lastItem) {
        e.preventDefault();
        firstItem.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previous?.focus?.();
    };
  }, []);

  const handleBackdrop = () => {
    if (!busy && !dirty) onClose();
  };

  return (
    <div className="modal-overlay" onClick={handleBackdrop}>
      <Tag
        ref={boxRef}
        className="modal-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={onSubmit}
      >
        <h2 className="modal-title" id="modal-title">
          {title}
        </h2>
        {children}
      </Tag>
    </div>
  );
}
