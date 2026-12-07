import { useEffect, useId, useRef } from 'react';
import Icon from '../../Icon';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export default function Dialog({
  title,
  eyebrow,
  onClose,
  children,
  footer,
  size = 'default',
}) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const previousFocus = document.activeElement;
    const originalOverflow = document.body.style.overflow;
    const dialog = dialogRef.current;
    document.body.style.overflow = 'hidden';

    const getFocusable = () =>
      Array.from(dialog?.querySelectorAll(FOCUSABLE_SELECTOR) ?? []);

    const frame = window.requestAnimationFrame(() => {
      const preferred = dialog?.querySelector('[data-autofocus]');
      const first = getFocusable()[0];
      (preferred ?? first ?? dialog)?.focus();
    });

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current?.();
        return;
      }

      if (event.key !== 'Tab') return;

      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        dialog?.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === dialog)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
      if (previousFocus && document.contains(previousFocus)) {
        previousFocus.focus();
      }
    };
  }, []);

  const sizeClass = size === 'default' ? '' : ` bw-modal--${size}`;

  return (
    <div className="bw-modal-backdrop" role="presentation">
      <div
        className={`bw-modal${sizeClass}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={dialogRef}
        tabIndex={-1}
      >
        <div className="bw-modal__head">
          <div className="bw-modal__heading">
            {eyebrow && <span className="bw-eyebrow">{eyebrow}</span>}
            <h2 id={titleId}>{title}</h2>
          </div>
          <button
            type="button"
            className="bw-iconbtn bw-modal__close"
            onClick={onClose}
            aria-label="Cerrar ventana"
          >
            <Icon name="close" size={19} />
          </button>
        </div>

        <div className="bw-modal__body">{children}</div>

        {footer && <div className="bw-modal__foot">{footer}</div>}
      </div>
    </div>
  );
}
