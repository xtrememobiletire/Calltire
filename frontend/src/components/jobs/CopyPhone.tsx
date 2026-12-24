import { toast } from 'sonner';

/** Phone number that copies on click, for dialling in an outside call app. */
export default function CopyPhone({ phone }: { phone: string }) {
  return (
    <button
      type="button"
      title="Copy phone number"
      onClick={(e) => {
        e.stopPropagation();
        navigator.clipboard
          .writeText(phone)
          .then(() => toast.success('Phone number copied'))
          .catch(() => toast.error('Could not copy the number'));
      }}
      className="-my-1 inline-block cursor-pointer whitespace-nowrap rounded-sm py-1 tabular-nums underline-offset-2 hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-slate-900"
    >
      {phone}
    </button>
  );
}
