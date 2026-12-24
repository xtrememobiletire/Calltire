import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';
import Button from './Button';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Open dialogs, oldest first. Only the last one reacts to Escape. */
const openPanels: HTMLElement[] = [];
let restorePage = () => {};

function lockPage() {
  const { style } = document.body;
  const { overflow, paddingRight } = style;
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  style.overflow = 'hidden';
  if (scrollbar > 0) style.paddingRight = `${scrollbar}px`;
  restorePage = () => {
    style.overflow = overflow;
    style.paddingRight = paddingRight;
  };
}

interface DialogProps extends Omit<ComponentProps<'div'>, 'title' | 'ref' | 'role' | 'tabIndex' | 'onKeyDown'> {
  /** Draws the title bar with a close button. Without it, pass aria-label and draw your own. */
  title?: ReactNode;
  description?: ReactNode;
  /** Extra controls in the title bar, left of the close button. */
  actions?: ReactNode;
  /** Runs on the close button and on Escape. */
  onClose?: () => void;
  /** A request is running: the dialog cannot be dismissed. */
  busy?: boolean;
  /** Also close on a click outside the panel. Off by default so a stray click cannot lose typed data. */
  closeOnBackdrop?: boolean;
  /** fill covers the whole screen on phones and is centred from tablet up. */
  placement?: 'center' | 'right' | 'fill';
}

const OVERLAY = {
  center: 'overflow-y-auto p-3 sm:p-4',
  fill: 'sm:p-4',
  right: 'justify-end pl-10',
};
const PANEL = {
  center: 'm-auto max-w-lg rounded-xl border border-slate-200',
  fill: 'm-auto flex flex-col overflow-hidden sm:rounded-xl sm:border sm:border-slate-200',
  right: 'flex h-full max-w-md flex-col border-l border-slate-200',
};

/**
 * Backdrop, panel and title bar for every dialog and side drawer. Mount it only while open.
 * Holds keyboard focus inside, returns it on close, and stops the page behind from scrolling.
 */
export default function Dialog({
  title,
  description,
  actions,
  onClose,
  busy = false,
  closeOnBackdrop = false,
  placement = 'center',
  className,
  children,
  ...props
}: DialogProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const dismiss = busy ? undefined : onClose;
  const dismissRef = useRef(dismiss);
  const pressedBackdrop = useRef(false);
  // Read while rendering: an autoFocus field inside the dialog takes focus before effects run.
  const [opener] = useState(() => document.activeElement);

  useEffect(() => {
    dismissRef.current = dismiss;
  }, [dismiss]);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (openPanels.length === 0) lockPage();
    openPanels.push(panel);
    if (!panel.contains(document.activeElement)) panel.focus({ preventScroll: true });

    const handleEscape = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || openPanels.at(-1) !== panel) return;
      // Marks the key as used, so a dialog underneath does not close as well.
      e.preventDefault();
      dismissRef.current?.();
    };
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('keydown', handleEscape);
      openPanels.splice(openPanels.indexOf(panel), 1);
      if (openPanels.length === 0) restorePage();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [opener]);

  const keepFocusInside = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab' || e.defaultPrevented) return;
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (el) => el.getClientRects().length > 0
    );
    const first = items[0];
    const last = items.at(-1);
    if (!first || !last) {
      e.preventDefault();
    } else if (e.shiftKey && (document.activeElement === first || document.activeElement === e.currentTarget)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const isBackdrop = (e: MouseEvent) => e.target === e.currentTarget;

  return (
    <div
      role="presentation"
      className={cn('fixed inset-0 z-50 flex bg-slate-900/50', OVERLAY[placement])}
      onMouseDown={(e) => {
        pressedBackdrop.current = isBackdrop(e);
      }}
      onClick={(e) => {
        // The press must start outside too: dragging a text selection out of a field is not a click outside.
        if (closeOnBackdrop && pressedBackdrop.current && isBackdrop(e)) dismiss?.();
      }}
    >
      <div
        aria-labelledby={title ? titleId : undefined}
        {...props}
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        onKeyDown={keepFocusInside}
        className={cn('w-full bg-white text-slate-900 shadow-xl outline-none', PANEL[placement], className)}
      >
        {title && (
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 py-3 pl-4 pr-3 sm:pl-5">
            <div className="min-w-0">
              <h2 id={titleId} className="text-base font-semibold leading-6">
                {title}
              </h2>
              {description && <p className="text-xs text-slate-500">{description}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {actions}
              {onClose && (
                <Button variant="ghost" size="icon" onClick={onClose} disabled={busy} aria-label="Close">
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
