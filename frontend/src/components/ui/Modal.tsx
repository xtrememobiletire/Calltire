import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';
import Button from './Button';
import Dialog from './Dialog';

interface ModalProps {
  isOpen: boolean;
  onClose?: () => void;
  title?: string;
  children: ReactNode;
  maxWidth?: string;
}

/** Dialog with a body that scrolls under a fixed title bar. Closes on a click outside. */
export default function Modal({ isOpen, onClose, title, children, maxWidth = 'max-w-lg' }: ModalProps) {
  if (!isOpen) return null;

  return (
    <Dialog
      title={title}
      onClose={onClose}
      closeOnBackdrop
      className={cn('relative flex max-h-[calc(100dvh-1.5rem)] flex-col overflow-hidden sm:max-h-[92dvh]', maxWidth)}
    >
      {!title && onClose && (
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="absolute right-3 top-3 z-10 bg-white"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </Button>
      )}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
    </Dialog>
  );
}
