import { useState } from 'react';
import { Truck, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { formatCurrency, centsToDollars } from '../../utils/currency';
import { cleanText } from '../../utils/displayFormatters';
import { useTenant } from '../../context/TenantContext';
import type { FleetItem } from '../../services/fleetService';
import { Table, Td, Th } from '../ui/Table';

interface FleetTableProps {
  fleets: FleetItem[];
  onSelectFleet?: (fleet: FleetItem) => void;
}

export default function FleetTable({ fleets, onSelectFleet }: FleetTableProps) {
  const { currencySymbol } = useTenant();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!fleets || fleets.length === 0) return null;

  const handleCopyInvite = (f: FleetItem, e: React.MouseEvent) => {
    e.stopPropagation();
    const inviteText = `🏢 CALL TIRE Inc. — Fleet Manager Portal
🔗 Portal: ${window.location.origin}/login
📧 Login Email: ${f.email || '—'}
🏷️ Fleet Code: ${f.fleetCode || f.id}`;

    navigator.clipboard.writeText(inviteText);
    setCopiedId(f.id);
    toast.success(`Copied portal link for ${f.companyName || f.name}`);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <Table framed>
        <thead>
          <tr>
            <Th>Fleet ID</Th>
            <Th>Company Name</Th>
            <Th>Portal Login</Th>
            <Th>Primary Contact</Th>
            <Th>Payment Terms</Th>
            <Th>Enrolled Vehicles</Th>
            <Th className="text-right">Credit Limit</Th>
            <Th className="text-right">Outstanding</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {fleets.map((f) => (
            <tr
              key={f.id}
              onClick={() => onSelectFleet?.(f)}
              className="hover:bg-slate-50/70 transition-colors cursor-pointer"
            >
              <Td>
                <span className="inline-flex items-center px-2 py-0.5 rounded font-mono font-bold text-xs bg-slate-100 text-slate-800 border border-slate-200 whitespace-nowrap">
                  {f.fleetCode || (f.id ? `XMT-${f.id.slice(0, 4).toUpperCase()}` : '—')}
                </span>
              </Td>
              <Td>
                <div className="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-1.5">
                  <Truck size={15} className="text-red-600 shrink-0" />
                  <span>{cleanText(f.companyName || f.name)}</span>
                </div>
              </Td>
              <Td onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between gap-1.5">
                  <div>
                    {f.email ? (
                      <span className="text-xs text-slate-800 font-semibold block">
                        {f.email}
                      </span>
                    ) : (
                      <span className="text-slate-400 text-xs italic">No login email</span>
                    )}
                    {f.poaEmail && (
                      <span className="text-xs text-slate-500 block truncate" title={`Billing: ${f.poaEmail}`}>
                        Billing: {f.poaEmail}
                      </span>
                    )}
                  </div>
                  {f.email && (
                    <button
                      type="button"
                      onClick={(e) => handleCopyInvite(f, e)}
                      title="Copy portal URL & login info"
                      className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
                    >
                      {copiedId === f.id ? (
                        <Check size={13} className="text-emerald-600" />
                      ) : (
                        <Copy size={13} />
                      )}
                    </button>
                  )}
                </div>
              </Td>
              <Td>
                <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  {f.fleetManager ? (
                    <>
                      <span className="inline-flex items-center px-1.5 py-0.2 rounded text-xs font-extrabold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
                        FM
                      </span>
                      <span>{f.fleetManager}</span>
                    </>
                  ) : (
                    <span>{f.contactName || f.contactPerson || 'Corporate'}</span>
                  )}
                </div>
                <div className="text-xs font-mono text-slate-500">{f.phone || '—'}</div>
              </Td>
              <Td>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
                  {f.paymentTerms || 'NET_30'}
                </span>
              </Td>
              <Td>
                <div className="text-xs text-slate-600 font-medium">
                  {f.vehicles?.length || 0} fleet rigs
                </div>
              </Td>
              <Td className="text-right text-slate-700 tabular-nums">
                {f.creditLimitCents ? formatCurrency(centsToDollars(f.creditLimitCents), currencySymbol) : 'Unlimited'}
              </Td>
              <Td className="text-right font-bold text-red-600 tabular-nums">
                {formatCurrency(centsToDollars(f.outstandingBalanceCents || 0), currencySymbol)}
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
  );
}
