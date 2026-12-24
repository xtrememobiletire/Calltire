import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { REGIONS, type RegionCode } from '../../constants/regions';
import { cn } from '../../utils/cn';
import { cleanText } from '../../utils/displayFormatters';
import Button from '../ui/Button';
import { TOUCH } from './portalDisplay';

export type FleetTab =
  | 'dashboard'
  | 'vehicles'
  | 'drivers'
  | 'request'
  | 'status'
  | 'pending-invoices'
  | 'paid-invoices';

interface FleetShellProps {
  tab: FleetTab;
  onTabChange: (tab: FleetTab) => void;
  /** Shown next to a menu item. Left out while unknown. */
  counts: Partial<Record<FleetTab, number>>;
  fleet: any;
  regionCode: RegionCode;
  children: ReactNode;
}

const MENU: { id: FleetTab; label: string }[] = [
  { id: 'dashboard', label: 'Overview' },
  { id: 'request', label: 'Request service' },
  { id: 'status', label: 'Service requests' },
  { id: 'vehicles', label: 'Vehicles' },
  { id: 'drivers', label: 'Drivers' },
  { id: 'pending-invoices', label: 'Unpaid invoices' },
  { id: 'paid-invoices', label: 'Paid invoices' },
];

/** Menu, top bar and scroll area. The portal sits outside the staff layout, so it draws its own. */
export default function FleetShell({ tab, onTabChange, counts, fleet, regionCode, children }: FleetShellProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const openTab = (next: FleetTab) => {
    onTabChange(next);
    setIsMenuOpen(false);
  };
  const companyName = cleanText(fleet?.companyName) || 'Fleet account';

  return (
    <div className="flex h-[100dvh] max-h-[100dvh] overflow-hidden bg-slate-50 font-sans text-slate-900 antialiased">
      {isMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 md:hidden"
          onClick={() => setIsMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex h-full w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:static',
          !isMenuOpen && 'max-md:hidden'
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-4">
          <button
            type="button"
            onClick={() => openTab('dashboard')}
            aria-label="Call Tire, go to overview"
            className="cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <img src="/logo-on-light.png" alt="" className="h-10 w-auto max-w-36 object-contain" />
          </button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMenuOpen(false)}
            aria-label="Close menu"
            title="Close menu"
            className="size-11 md:hidden"
          >
            <X className="size-5" />
          </Button>
        </div>

        <nav aria-label="Fleet portal" className="min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain p-3">
          {MENU.map(({ id, label }) => {
            const count = counts[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => openTab(id)}
                aria-current={tab === id ? 'page' : undefined}
                className={cn(
                  'flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-slate-900 md:min-h-10',
                  tab === id
                    ? 'bg-slate-100 font-semibold text-slate-900'
                    : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                )}
              >
                {label}
                {Boolean(count) && <span className="text-[13px] font-medium tabular-nums text-slate-500">{count}</span>}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0 space-y-3 border-t border-slate-200 p-4">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold leading-5 text-slate-900">{companyName}</p>
            {user?.fullName && <p className="truncate text-xs leading-4.5 text-slate-500">{user.fullName}</p>}
          </div>
          <Button onClick={() => logout()} className={cn(TOUCH, 'w-full')}>
            <LogOut className="size-4" />
            Sign out
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMenuOpen(true)}
              aria-label="Open menu"
              title="Open menu"
              className="-ml-2 size-11 md:hidden"
            >
              <Menu className="size-5" />
            </Button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-5">{companyName}</p>
              {fleet && (
                <p className="truncate text-xs leading-4.5 text-slate-500">
                  {[fleet.accountCode, REGIONS[regionCode]?.name].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>
          </div>
          {(user?.role === 'ADMIN' || user?.role === 'GENERAL_MANAGER') && (
            <Button onClick={() => navigate('/dashboard')} className={TOUCH}>
              <ArrowLeft className="size-4" />
              Back to CRM
            </Button>
          )}
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
