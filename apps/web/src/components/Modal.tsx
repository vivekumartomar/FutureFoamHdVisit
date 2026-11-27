import { useEffect, useId, useRef, type ReactNode } from 'react';
export function Modal({
  title,
  onClose,
  children,
  footer,
  kind = 'form',
  busy = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  kind?: 'form' | 'visit' | 'image' | 'confirm' | 'upload';
  busy?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null),
    titleId = useId(),
    closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = busy ? () => undefined : onClose;
  }, [onClose, busy]);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const dialog = ref.current;
    const focusables = () =>
      Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          'button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]',
        ) ?? [],
      );
    (focusables()[0] ?? dialog)?.focus();
    function key(event: KeyboardEvent) {
      if (Array.from(document.querySelectorAll('[role=dialog][aria-modal=true]')).at(-1) !== dialog)
        return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
      }
      if (event.key === 'Tab') {
        const items = focusables(),
          first = items[0],
          last = items.at(-1);
        if (!first) {
          event.preventDefault();
          return;
        }
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('keydown', key);
      previous?.focus();
    };
  }, []);
  return (
    <div className="modal-backdrop">
      <div
        ref={ref}
        className={`modal modal--${kind}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="modal-title">
          <h2 id={titleId}>{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" disabled={busy}>
            ×
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
export function ConfirmDialog({
  message,
  onCancel,
  onConfirm,
  busy = false,
  title = 'Confirm',
}: {
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
  busy?: boolean;
  title?: string;
}) {
  return (
    <Modal
      title={title}
      kind="confirm"
      busy={busy}
      onClose={onCancel}
      footer={
        <>
          <button type="button" onClick={onConfirm} disabled={busy}>
            Yes
          </button>
          <button type="button" onClick={onCancel} disabled={busy}>
            No
          </button>
        </>
      }
    >
      <div className="confirmation-message">
        <span aria-hidden="true">?</span>
        <p>{message}</p>
      </div>
    </Modal>
  );
}
