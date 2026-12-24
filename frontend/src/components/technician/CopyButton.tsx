import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import Button from '../ui/Button';

interface CopyButtonProps {
  text: string;
  /** What is copied, e.g. "Address". */
  what: string;
}

/** Thumb-sized copy button for the driver screens. */
export default function CopyButton({ text, what }: CopyButtonProps) {
  const label = `Copy ${what.toLowerCase()}`;
  return (
    <Button
      size="icon"
      className="size-11"
      aria-label={label}
      title={label}
      onClick={() => {
        navigator.clipboard
          .writeText(text)
          .then(() => toast.success(`${what} copied`))
          .catch(() => toast.error(`Could not copy the ${what.toLowerCase()}`));
      }}
    >
      <Copy className="size-4" />
    </Button>
  );
}
