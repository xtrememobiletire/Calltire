import { useState, useEffect, useRef } from 'react';
import {
  X,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import { accountingService } from '../../services/accountingService';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'sonner';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Dialog from '../ui/Dialog';
import StatusDot from '../ui/StatusDot';
import { REGIONS } from '../../constants/regions';
import { Field } from './InvoiceFields';

interface InvoicePdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoiceId: string;
  initialSendMode?: boolean;
  onStatusUpdated?: () => void;
}

const REGIONAL_HUBS = {
  CA: {
    country: 'Canada',
    address: '857 Winterton Way, Mississauga, ON L5V 1Z5',
    phone: '+1 (416) 555-0192',
    taxLabel: 'HST (13%)',
    paymentEmail: 'Payments@CallTire.net',
    bankInfo: 'Interac E-Transfer to Payments@CallTire.net\nDirect Deposit: TD Canada Trust (Transit: 01922, Inst: 004)',
  },
  US: {
    country: 'United States',
    address: '11815 Medway Church Loop, Manassas, VA 20109',
    phone: '+1 (703) 555-0144',
    taxLabel: 'Sales Tax (8%)',
    paymentEmail: 'Payments@CallTire.net',
    bankInfo: 'ACH / Wire Remittance: Wells Fargo Bank, N.A.\nZelle Transfer: Payments@CallTire.net',
  },
  UK: {
    country: 'United Kingdom',
    address: 'Independent UK Hub, 24-28 Holborn, London EC1N 2HT',
    phone: '+44 20 7946 0912',
    taxLabel: 'VAT (20%)',
    paymentEmail: 'Payments@CallTire.net',
    bankInfo: 'Faster Payments / BACS: Barclays Bank PLC\nSort Code: 20-00-00, Account No: 83921048',
  },
};

/**
 * Load and render a printable invoice when open, with local address overrides
 * and a Mark Paid action. Address edits affect the preview/printout without saving.
 */
export default function InvoicePdfModal({
  isOpen,
  onClose,
  invoiceId,
  initialSendMode = false,
  onStatusUpdated,
}: InvoicePdfModalProps) {
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const { user } = useAuth();
  const isPortalClient = user?.role === 'FLEET_MANAGER' || user?.role === 'CUSTOMER_MEMBER';

  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false);

  // Editable Regional Company Address & Client Address
  const [selectedCountryCode, setSelectedCountryCode] = useState<'CA' | 'US' | 'UK'>('CA');
  const [companyAddress, setCompanyAddress] = useState('');
  const [companyPhone, setCompanyPhone] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [emailSubject, setEmailSubject] = useState('');

  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && invoiceId) {
      setLoading(true);
      accountingService
        .getInvoicePdfData(invoiceId)
        .then((res) => {
          setData(res);
          const cCode = (res.countryCode || 'CA') as 'CA' | 'US' | 'UK';
          setSelectedCountryCode(cCode);
          setCompanyAddress(res.company?.hub?.address || REGIONAL_HUBS[cCode]?.address || '');
          setCompanyPhone(res.company?.hub?.phone || REGIONAL_HUBS[cCode]?.phone || '');
          setClientName(res.billTo?.name || '');
          setClientAddress(res.billTo?.address || '');
          setClientPhone(res.billTo?.phone || '');
          setClientEmail(res.billTo?.email || '');
          setEmailSubject(`CALL TIRE Inc. - Invoice #${res.invoiceNumber || ''}`);
          if (initialSendMode) setIsEditingAddress(true);
        })
        .catch(() => {
          toast.error('Failed to load invoice details');
          onClose();
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen, invoiceId]);

  /** Select a regional hub and replace the preview's company address and phone. */
  const handleCountryHubChange = (cc: 'CA' | 'US' | 'UK') => {
    setSelectedCountryCode(cc);
    const hub = REGIONAL_HUBS[cc];
    setCompanyAddress(hub.address);
    setCompanyPhone(hub.phone);
  };

  /** Restore preview contacts and hub selection from the loaded invoice, if available. */
  const handleResetAddresses = () => {
    if (!data) return;
    const cCode = (data.countryCode || 'CA') as 'CA' | 'US' | 'UK';
    setSelectedCountryCode(cCode);
    setCompanyAddress(data.company?.hub?.address || REGIONAL_HUBS[cCode]?.address || '');
    setCompanyPhone(data.company?.hub?.phone || REGIONAL_HUBS[cCode]?.phone || '');
    setClientName(data.billTo?.name || '');
    setClientAddress(data.billTo?.address || '');
    setClientPhone(data.billTo?.phone || '');
    setClientEmail(data.billTo?.email || '');
    setEmailSubject(`CALL TIRE Inc. - Invoice #${data.invoiceNumber || ''}`);
    toast.success('Addresses reset to default record');
  };

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  /**
   * Mark the invoice PAID, update the local preview, and notify onStatusUpdated;
   * request failures are shown as an error toast.
   */
  const handleMarkPaid = async () => {
    try {
      setUpdating(true);
      await accountingService.updateInvoiceStatus(invoiceId, 'PAID');
      toast.success('Invoice marked as PAID');
      if (data) {
        setData({
          ...data,
          status: 'PAID',
          summary: { ...data.summary, isPaid: true, balanceDue: '$0.00' },
        });
      }
      onStatusUpdated?.();
    } catch {
      toast.error('Failed to update invoice status');
    } finally {
      setUpdating(false);
    }
  };


  const handleSendEmail = async () => {
    if (!clientEmail || !clientEmail.trim()) {
      toast.error('Please enter a valid Client Email before sending');
      setIsEditingAddress(true);
      return;
    }
    try {
      setIsSendingEmail(true);
      await accountingService.sendInvoiceEmail(invoiceId, {
        recipientEmail: clientEmail.trim(),
        clientName,
        clientAddress,
        clientPhone,
        subject: emailSubject.trim() || undefined,
      });
      toast.success(`Invoice #${data?.invoiceNumber || ''} emailed successfully to ${clientEmail.trim()}!`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Failed to send invoice email');
    } finally {
      setIsSendingEmail(false);
    }
  };

  const activeHub = REGIONAL_HUBS[selectedCountryCode] || REGIONAL_HUBS.CA;

  return (
    <Dialog
      aria-label="Invoice"
      onClose={onClose}
      className="flex max-h-[96vh] max-w-4xl flex-col overflow-hidden"
    >
      {/* Print-specific style sheet override */}
      <style>{`
      @media print {
        @page {
          size: A4 portrait;
          margin: 0;
        }
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        body * {
          visibility: hidden;
        }
        #invoice-printable-document, #invoice-printable-document * {
          visibility: visible;
        }
        #invoice-printable-document {
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          max-width: 100% !important;
          min-height: 100% !important;
          margin: 0 !important;
          padding: 12mm 15mm !important;
          border: none !important;
          box-shadow: none !important;
          border-radius: 0 !important;
          background: #ffffff !important;
          z-index: 999999 !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .no-print {
          display: none !important;
        }
      }
      `}</style>
      <div className="no-print flex shrink-0 flex-wrap items-center gap-x-4 gap-y-3 border-b border-slate-200 py-3 pl-4 pr-3 sm:pl-5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3">
          <h2 className="text-base font-semibold leading-6 tabular-nums text-slate-900">
            {data?.invoiceNumber || 'Invoice'}
          </h2>
          {data && <StatusDot status={data.status} />}
        </div>

        <div className="order-last grid w-full grid-cols-2 gap-2 *:min-h-11 sm:flex sm:*:min-h-9 lg:order-none lg:w-auto">
          {!isPortalClient && (
            <>
              <Button onClick={() => setIsEditingAddress(!isEditingAddress)} aria-expanded={isEditingAddress}>
                {isEditingAddress ? 'Close details' : 'Edit details'}
              </Button>
              {data && data.status !== 'PAID' && (
                <Button disabled={updating} onClick={handleMarkPaid}>
                  {updating ? 'Saving' : 'Mark as paid'}
                </Button>
              )}
              <Button
                disabled={isSendingEmail}
                onClick={handleSendEmail}
                variant={initialSendMode ? 'primary' : 'secondary'}
                title={clientEmail ? `Emails the invoice to ${clientEmail}` : 'Add the client email first'}
              >
                {isSendingEmail ? 'Sending' : 'Email to client'}
              </Button>
            </>
          )}
          <Button
            onClick={handlePrint}
            variant={initialSendMode && !isPortalClient ? 'secondary' : 'primary'}
            className={isPortalClient ? 'col-span-2' : undefined}
          >
            Print or save PDF
          </Button>
        </div>

        <Button onClick={onClose} variant="ghost" size="icon" aria-label="Close" className="max-sm:size-11">
          <X size={16} />
        </Button>
      </div>

      {isEditingAddress && (
        <div className="no-print max-h-[45vh] shrink-0 overflow-y-auto border-b border-slate-200 px-4 py-4 sm:px-5">
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
            <p className="max-w-xl text-[13px] leading-5 text-slate-600">
              Changes show on this invoice until you close it and are not saved to the record. The email uses the client
              details below, but not the company address and phone.
            </p>
            <Button size="sm" onClick={handleResetAddresses} className="max-sm:min-h-11">
              Reset details
            </Button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
            <fieldset className="min-w-0 space-y-3">
              <legend className="mb-3 text-[15px] font-semibold leading-6 text-slate-900">Client</legend>
              <Field label="Name">
                <Input type="text" value={clientName} onChange={(e) => setClientName(e.target.value)} />
              </Field>
              <Field label="Email">
                <Input type="text" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} />
              </Field>
              <Field label="Phone">
                <Input type="text" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} />
              </Field>
              <Field label="Address">
                <Input type="text" value={clientAddress} onChange={(e) => setClientAddress(e.target.value)} />
              </Field>
              <Field label="Email subject">
                <Input type="text" value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} />
              </Field>
            </fieldset>

            <fieldset className="min-w-0 space-y-3">
              <legend className="mb-3 text-[15px] font-semibold leading-6 text-slate-900">Our office</legend>
              <Field label="Region">
                <Select
                  value={selectedCountryCode}
                  onChange={(e) => handleCountryHubChange(e.target.value as 'CA' | 'US' | 'UK')}
                >
                  {Object.values(REGIONS).map(({ code, name }) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Address">
                <Input type="text" value={companyAddress} onChange={(e) => setCompanyAddress(e.target.value)} />
              </Field>
              <Field label="Phone">
                <Input type="text" value={companyPhone} onChange={(e) => setCompanyPhone(e.target.value)} />
              </Field>
            </fieldset>
          </div>
        </div>
      )}

      {/* Scrollable Document Container */}
      <div className="overflow-y-auto flex-1 p-4 sm:p-8 bg-slate-100 flex justify-center">
        {loading ? (
          <p role="status" className="py-16 text-center text-[13px] text-slate-600">
            Loading invoice
          </p>
        ) : !data ? (
          <p className="py-16 text-center text-[13px] text-slate-600">Could not load the invoice. Close this and open it again.</p>
        ) : (
          /* Printable Invoice Document conforming to Graphic Template */
          <div
            id="invoice-printable-document"
            ref={printRef}
            className="bg-white shadow-lg w-full max-w-[210mm] min-h-[297mm] p-8 sm:p-12 relative flex flex-col justify-between text-slate-800 font-sans border border-slate-200"
          >
            {/* TOP GEOMETRIC ACCENTS (Red & Slate Polygons matching template) */}
            <div className="absolute top-0 right-0 w-64 h-24 overflow-hidden pointer-events-none z-0">
              <svg
                viewBox="0 0 250 100"
                className="w-full h-full"
                preserveAspectRatio="none"
              >
                {/* Dark slate backdrop polygon */}
                <polygon points="60,0 250,0 250,100 140,40" fill="#1e293b" />
                {/* Striking bright red polygon */}
                <polygon points="120,0 250,0 250,80 170,0" fill="#dc2626" />
                {/* Red diamond accent */}
                <rect x="135" y="12" width="16" height="16" transform="rotate(45 143 20)" fill="#ef4444" />
                {/* White thin outline diamond */}
                <rect x="110" y="24" width="14" height="14" transform="rotate(45 117 31)" fill="none" stroke="#ffffff" strokeWidth="1.5" opacity="0.9" />
              </svg>
            </div>

            {/* Main Content Area */}
            <div className="space-y-6 relative z-10 pt-4 sm:pt-6">
              {/* 1. Header: Brand + Invoice Title */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                {/* Company Brand */}
                <div>
                  <div className="flex items-center gap-4">
                    <img
                      src="/logo.png?v=4"
                      alt="CALL TIRE Inc."
                      className="h-16 sm:h-20 w-auto object-contain rounded-lg shrink-0"
                    />
                    <div>
                      <p className="text-xs font-bold text-red-600 uppercase tracking-wider">
                        24/7 Mobile Tire Service & Roadside Dispatch
                      </p>
                      {/* Regional Hub Address Details */}
                      <div className="text-xs text-slate-600 mt-1.5 space-y-0.5">
                        <p className="flex items-center gap-1.5 font-medium">
                          <MapPin size={12} className="text-red-600 shrink-0" />
                          <span>{companyAddress}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Phone size={12} className="text-red-600 shrink-0" />
                          <span>{companyPhone}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Mail size={12} className="text-red-600 shrink-0" />
                          <span>{data?.company?.paymentEmail || activeHub.paymentEmail}</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Invoice Header Badge - placed below the geometric corner without collision */}
                <div className="sm:text-right mt-2 sm:mt-0">
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight uppercase">
                    INVOICE
                  </h2>
                  <div className="font-mono font-black text-sm text-red-600 mt-0.5">
                    #{data.invoiceNumber}
                  </div>
                  <div className="text-xs text-slate-600 mt-2 space-y-0.5">
                    <p>
                      <span className="font-semibold text-slate-700">Date:</span> {data.issueDate}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-700">Due Date:</span> {data.dueDate}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-700">Currency:</span>{' '}
                      <span className="font-mono font-bold text-slate-900">{data.currency}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* 2. Invoice To / Bill To Box */}
              <div className="pt-2 pb-1 border-t-2 border-red-600">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <span className="font-black text-red-600 text-xs tracking-wider uppercase block mb-1">
                      INVOICE TO:
                    </span>
                    <h3 className="font-bold text-slate-900 text-sm">
                      {clientName || 'Valued Customer'}
                    </h3>
                    {data.billTo?.contactPerson && (
                      <p className="text-xs text-slate-600">Attn: {data.billTo.contactPerson}</p>
                    )}
                    {clientAddress ? (
                      <p className="text-xs text-slate-600 mt-0.5">{clientAddress}</p>
                    ) : (
                      <p className="text-xs text-slate-400 italic mt-0.5">Commercial Service Address on Record</p>
                    )}
                    {clientPhone && (
                      <p className="text-xs text-slate-600 font-mono mt-0.5">{clientPhone}</p>
                    )}
                    {clientEmail && (
                      <p className="text-xs text-slate-600 mt-0.5">{clientEmail}</p>
                    )}
                  </div>

                  <div className="sm:text-right text-xs space-y-1">
                    {data.billTo?.fleetCode && (
                      <p className="text-slate-600">
                        <span className="font-semibold text-slate-700">Corporate Account:</span>{' '}
                        <span className="font-mono font-bold text-slate-900">{data.billTo.fleetCode}</span>
                      </p>
                    )}
                    <p className="text-slate-600">
                      <span className="font-semibold text-slate-700">Tax Category:</span>{' '}
                      <span>{data.summary?.taxRateFormatted}</span>
                    </p>
                    <p className="text-slate-600">
                      <span className="font-semibold text-slate-700">Status:</span>{' '}
                      <span className="font-bold text-red-600 uppercase">{data.status}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* 3. Line Items Table */}
              <div className="overflow-hidden border border-slate-300 rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-white font-bold text-xs uppercase tracking-wider">
                    <tr>
                      <th className="py-2.5 px-3 text-center w-12 border-r border-slate-700">SL.</th>
                      <th className="py-2.5 px-4 border-r border-slate-700">Item Descriptions</th>
                      <th className="py-2.5 px-3 text-right w-24 border-r border-slate-700">Price</th>
                      <th className="py-2.5 px-3 text-center w-16 border-r border-slate-700">Qty</th>
                      <th className="py-2.5 px-4 text-right w-28">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.items?.map((item: any, i: number) => (
                      <tr
                        key={i}
                        className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}
                      >
                        <td className="py-2.5 px-3 text-center font-mono text-slate-500 border-r border-slate-200">
                          {String(i + 1).padStart(2, '0')}
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-slate-800 border-r border-slate-200">
                          {item.details}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600 border-r border-slate-200">
                          {item.unitPriceFormatted}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono text-slate-800 border-r border-slate-200">
                          {item.quantity}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                          {item.totalFormatted}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* 4. Subtotals & Total Due (Right Aligned with Dark Slate Total Pill) */}
              <div className="flex justify-end pt-1">
                <div className="w-72 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600 py-0.5">
                    <span className="font-semibold">Sub Total:</span>
                    <span className="font-mono font-bold text-slate-800">{data.summary?.subtotal}</span>
                  </div>

                  {data.summary?.discount && (
                    <div className="flex justify-between text-emerald-600 py-0.5">
                      <span className="font-semibold">Discount:</span>
                      <span className="font-mono font-bold">-{data.summary.discount}</span>
                    </div>
                  )}

                  {data.summary?.depositCredited && (
                    <div className="flex justify-between text-emerald-600 py-0.5">
                      <span className="font-semibold">Deposit Credited:</span>
                      <span className="font-mono font-bold">-{data.summary.depositCredited}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-slate-600 py-0.5">
                    <span className="font-semibold">
                      Tax ({data.summary?.taxRateFormatted}):
                    </span>
                    <span className="font-mono font-bold text-slate-800">{data.summary?.tax}</span>
                  </div>

                  {/* Dark Slate Pill Total Box from Template */}
                  <div className="bg-slate-900 text-white rounded-lg p-2.5 px-3.5 flex items-center justify-between shadow-xs mt-2">
                    <span className="font-black uppercase tracking-wider text-xs">TOTAL:</span>
                    <span className="font-mono font-black text-base text-red-400">
                      {data.summary?.grandTotal}
                    </span>
                  </div>

                  {data.summary?.amountPaid && data.summary.amountPaid !== '$0.00' && (
                    <div className="flex justify-between text-slate-600 pt-1 text-xs">
                      <span>Amount Paid:</span>
                      <span className="font-mono font-semibold text-emerald-600">
                        {data.summary.amountPaid}
                      </span>
                    </div>
                  )}

                  {data.summary?.balanceDue && data.summary.balanceDue !== data.summary.grandTotal && (
                    <div className="flex justify-between text-red-600 font-bold pt-0.5 text-xs">
                      <span>Balance Due:</span>
                      <span className="font-mono font-black">{data.summary.balanceDue}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* 5. Payment Info, Terms, and Signature Section */}
              <div className="pt-4 border-t-2 border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
                {/* Payment Info */}
                <div className="space-y-1">
                  <span className="font-black text-red-600 uppercase tracking-wider text-xs block">
                    PAYMENT INFO:
                  </span>
                  <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line font-medium">
                    {data?.company?.bankInfo || activeHub.bankInfo}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Reference: <strong className="font-mono text-slate-800">#{data.invoiceNumber}</strong>
                  </p>
                </div>

                {/* Terms & Conditions */}
                <div className="space-y-1">
                  <span className="font-black text-slate-800 uppercase tracking-wider text-xs block">
                    TERMS & CONDITIONS:
                  </span>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Payment is due upon receipt or according to pre-approved corporate billing terms. All tire service warranties are subject to initial torque specification verification after 100km.
                  </p>
                </div>

                {/* Authorized Signature */}
                <div className="flex flex-col justify-end items-center sm:items-end text-center sm:text-right pt-6 sm:pt-0">
                  <div className="w-44 border-b-2 border-slate-900 pb-1 mb-1" />
                  <span className="font-bold text-slate-800 uppercase text-xs tracking-wider">
                    AUTHORIZED SIGNATURE
                  </span>
                  <span className="text-xs text-slate-500">CALL TIRE Inc. Group</span>
                </div>
              </div>
            </div>

            {/* BOTTOM-LEFT GEOMETRIC ACCENT */}
            <div className="absolute bottom-0 left-0 w-48 h-20 overflow-hidden pointer-events-none z-0">
              <svg viewBox="0 0 200 80" className="w-full h-full" preserveAspectRatio="none">
                <polygon points="0,0 0,80 160,80 70,30" fill="#1e293b" />
                <polygon points="0,20 0,80 120,80 50,20" fill="#dc2626" />
                <rect x="65" y="45" width="14" height="14" transform="rotate(45 72 52)" fill="#ffffff" />
              </svg>
            </div>

            {/* 6. BOTTOM GEOMETRIC ACCENT & THANK YOU BAR */}
            <div className="mt-8 pt-4 border-t border-slate-200 relative z-10">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 bg-red-600 transform rotate-45" />
                  <span className="font-black text-slate-900 tracking-wider uppercase text-xs">
                    THANK YOU FOR YOUR BUSINESS!
                  </span>
                </div>
                <span className="text-xs text-slate-400 font-mono">
                  calltire.net • 24/7 Rapid Mobile Response
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
