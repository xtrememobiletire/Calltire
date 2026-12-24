import Input from '../ui/Input';
import Field from './Field';

interface DepositFieldsProps {
  currencySymbol: string;
  amountCents: number;
  onAmountChange: (cents: number) => void;
  photoUrl: string | null;
  onPhotoChange: (url: string | null) => void;
}

/** Deposit already paid, and a photo that is only previewed: the server does not store it yet. */
export default function DepositFields({
  currencySymbol,
  amountCents,
  onAmountChange,
  photoUrl,
  onPhotoChange,
}: DepositFieldsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={`Deposit paid (${currencySymbol})`}>
        {(id) => (
          <Input
            id={id}
            type="number"
            step="0.01"
            min="0"
            value={amountCents ? (amountCents / 100).toFixed(2) : ''}
            onChange={(e) => onAmountChange(Math.round((parseFloat(e.target.value) || 0) * 100))}
            placeholder="0.00"
          />
        )}
      </Field>
      <Field label="Photo of the receipt or damage">
        {(id) => (
          <input
            id={id}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              onPhotoChange(file ? URL.createObjectURL(file) : null);
            }}
            className="min-h-11 w-full cursor-pointer text-xs text-slate-600 file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-lg file:border file:border-solid file:border-slate-300 file:bg-white file:px-3 file:text-[13px] file:font-semibold file:text-slate-700 hover:file:bg-slate-50 sm:min-h-9 sm:file:min-h-9"
          />
        )}
      </Field>
      {photoUrl && (
        <div className="flex items-center gap-3 sm:col-span-2">
          <img src={photoUrl} alt="Your photo" className="size-14 shrink-0 rounded-lg border border-slate-200 object-cover" />
          <p className="text-xs leading-4.5 text-slate-500">
            This photo is only shown here. It is not sent with your request.
          </p>
        </div>
      )}
    </div>
  );
}
