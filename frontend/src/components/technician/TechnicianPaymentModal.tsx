import { useState, useEffect } from 'react';
import { Camera } from 'lucide-react';
import Modal from '../ui/Modal';
import { formatCurrency, centsToDollars } from '../../utils/currency';
import { toast } from 'sonner';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { PAYMENT_METHODS, jobSymbol } from './technicianJob';

interface TechnicianPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: any | null;
  currencySymbol: string;
  isSubmitting: boolean;
  onComplete: (data: { paymentMethod: 'CASH' | 'POS' | 'E_TRANSFER'; amountCents: number; receiptFile: File | null }) => void;
}

const METHODS = ['CASH', 'POS', 'E_TRANSFER'] as const;

export default function TechnicianPaymentModal({
  isOpen,
  onClose,
  job,
  currencySymbol,
  isSubmitting,
  onComplete,
}: TechnicianPaymentModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'POS' | 'E_TRANSFER'>('CASH');
  const [amountInput, setAmountInput] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const symbol = jobSymbol(job, currencySymbol);
  const requiredAmount = job?.totalCents ? centsToDollars(job.totalCents) : 0;

  useEffect(() => {
    if (job) {
      setAmountInput(requiredAmount > 0 ? requiredAmount.toFixed(2) : '');
      setReceiptFile(null);
      setReceiptPreview(null);
      setValidationError(null);
      setPaymentMethod('CASH');
    }
  }, [job?.id, requiredAmount]);

  const proofName = paymentMethod === 'POS' ? 'card slip' : 'e-transfer confirmation';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setReceiptFile(file);
      setReceiptPreview(URL.createObjectURL(file));
      setValidationError(null);
    }
  };

  const handleClearFile = () => {
    setReceiptFile(null);
    if (receiptPreview) {
      URL.revokeObjectURL(receiptPreview);
      setReceiptPreview(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amountInput);

    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      const err = 'Enter the amount you collected. It must be more than 0.';
      setValidationError(err);
      toast.error(err);
      return;
    }

    if (requiredAmount > 0 && parsedAmount < requiredAmount) {
      const err = `The amount cannot be less than the job total of ${formatCurrency(requiredAmount, symbol)}.`;
      setValidationError(err);
      toast.error(err);
      return;
    }

    if ((paymentMethod === 'POS' || paymentMethod === 'E_TRANSFER') && !receiptFile) {
      const err = `Add a photo of the ${proofName} to finish.`;
      setValidationError(err);
      toast.error(err);
      return;
    }

    const effectiveAmount = requiredAmount > 0 && parsedAmount > requiredAmount ? requiredAmount : parsedAmount;
    const cents = Math.round(effectiveAmount * 100);

    onComplete({
      paymentMethod,
      amountCents: cents,
      receiptFile,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSubmitting ? () => {} : onClose}
      title={`Complete job ${job?.jobCode || job?.jobNumber || ''}`}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-5 text-sm text-slate-700">
        <div className="flex items-baseline justify-between gap-3">
          <span>Job total</span>
          <span className="text-xl font-semibold tabular-nums text-slate-900">
            {requiredAmount > 0 ? formatCurrency(requiredAmount, symbol) : 'No amount set'}
          </span>
        </div>

        <fieldset>
          <legend className="mb-2 font-semibold text-slate-900">How did the customer pay?</legend>
          <div className="grid grid-cols-3 gap-2">
            {METHODS.map((method) => (
              <label
                key={method}
                className="relative flex min-h-12 cursor-pointer items-center justify-center rounded-lg border border-slate-300 px-1 text-center text-[13px] font-semibold leading-4.5 text-slate-700 has-checked:border-slate-900 has-checked:bg-slate-900 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-slate-900"
              >
                <input
                  type="radio"
                  name="payment-method"
                  value={method}
                  checked={paymentMethod === method}
                  onChange={() => setPaymentMethod(method)}
                  className="sr-only"
                />
                {PAYMENT_METHODS[method]}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="amount-collected" className="mb-2 block font-semibold text-slate-900">
            Amount collected ({symbol})
          </label>
          <Input
            id="amount-collected"
            type="number"
            inputMode="decimal"
            step="0.01"
            value={amountInput}
            onChange={(e) => {
              setAmountInput(e.target.value);
              setValidationError(null);
            }}
            placeholder="0.00"
            className="min-h-12 text-lg font-semibold tabular-nums sm:min-h-12 sm:text-lg"
          />
        </div>

        {(paymentMethod === 'POS' || paymentMethod === 'E_TRANSFER') && (
          <div>
            <p className="mb-2 font-semibold text-slate-900">Photo of the {proofName}</p>
            {receiptPreview ? (
              <div className="space-y-2">
                <img
                  src={receiptPreview}
                  alt={`Your photo of the ${proofName}`}
                  className="mx-auto max-h-48 rounded-lg border border-slate-200 object-contain"
                />
                <p className="text-xs">This photo is not saved in the system yet. Keep the original.</p>
                <Button size="lg" className="w-full" onClick={handleClearFile}>
                  Remove photo
                </Button>
              </div>
            ) : (
              <label className="btn-secondary btn-lg relative min-h-12 w-full has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-slate-900">
                <Camera className="size-4" />
                Add photo
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            )}
          </div>
        )}

        <div className="border-t border-slate-200 pt-4">
          {validationError && (
            <p role="alert" className="mb-3 font-medium text-red-700">
              {validationError}
            </p>
          )}
          <div className="grid grid-cols-[1fr_2fr] gap-2">
            <Button size="lg" className="min-h-12" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="lg" className="min-h-12 text-base" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : 'Complete job'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
