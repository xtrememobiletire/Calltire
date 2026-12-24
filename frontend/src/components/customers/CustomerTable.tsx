import { Car, ExternalLink } from 'lucide-react';
import { formatCurrency, centsToDollars } from '../../utils/currency';
import { cleanText } from '../../utils/displayFormatters';
import { useTenant } from '../../context/TenantContext';
import Button from '../ui/Button';
import { Table, Td, Th } from '../ui/Table';

interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  customerType?: 'RETAIL' | 'MEMBERSHIP' | string;
  membershipTier?: 'STANDARD' | 'GOLD' | 'PLATINUM' | string;
  membershipExpiresAt?: string;
  fleetCompany?: {
    id: string;
    companyName: string;
  } | null;
  vehicles?: any[];
  jobs?: any[];
  totalSpendCents?: number;
  createdAt: string;
}

interface CustomerTableProps {
  customers: Customer[];
  onSelectCustomer?: (customer: Customer) => void;
}

export default function CustomerTable({ customers, onSelectCustomer }: CustomerTableProps) {
  const { currencySymbol } = useTenant();

  if (!customers || customers.length === 0) return null;

  return (
    <Table framed>
        <thead>
          <tr>
            <Th>Customer Name</Th>
            <Th>Phone & Contact</Th>
            <Th>Account Type</Th>
            <Th>Vehicles</Th>
            <Th className="text-right">Lifetime Spent</Th>
            <Th className="text-center">Action</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {customers.map((c) => (
            <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
              <Td>
                <div className="font-bold text-slate-900 text-xs sm:text-sm">{cleanText(c.name)}</div>
                {c.email && <div className="text-xs text-slate-400">{c.email}</div>}
              </Td>
              <Td>
                <div className="font-mono text-xs text-slate-700 font-semibold tabular-nums">{c.phone}</div>
              </Td>
              <Td>
                {c.fleetCompany ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
                    Fleet: {cleanText(c.fleetCompany.companyName)}
                  </span>
                ) : c.customerType === 'MEMBERSHIP' ? (
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border whitespace-nowrap ${
                    c.membershipTier === 'PLATINUM'
                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                      : c.membershipTier === 'GOLD'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}>
                    ★ {c.membershipTier || 'STANDARD'} Member
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap">
                    Retail Customer
                  </span>
                )}
              </Td>
              <Td>
                <div className="flex items-center gap-1 text-xs text-slate-600">
                  <Car size={13} className="text-slate-400" />
                  <span>{c.vehicles?.length || 0} Registered</span>
                </div>
              </Td>
              <Td className="text-right font-bold text-slate-900 tabular-nums">
                {formatCurrency(centsToDollars(c.totalSpendCents || 0), currencySymbol)}
              </Td>
              <Td className="text-center">
                <Button
                  type="button"
                  onClick={() => onSelectCustomer?.(c)}
                  variant="ghost" size="icon"
                  title="View History"
                >
                  <ExternalLink size={15} />
                </Button>
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
  );
}
