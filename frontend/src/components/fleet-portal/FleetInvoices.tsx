import type { UseQueryResult } from '@tanstack/react-query';
import Button from '../ui/Button';
import PageHeader from '../ui/PageHeader';
import InvoiceList from './InvoiceList';
import QueryState from './QueryState';
import SearchField from './SearchField';

interface FleetInvoicesProps {
  title: string;
  empty: string;
  query: UseQueryResult<any>;
  /** What is left after the search. */
  invoices: any[];
  search: string;
  onSearchChange: (search: string) => void;
  onOpen: (invoiceId: string) => void;
  showPaidDate?: boolean;
}

export default function FleetInvoices({
  title,
  empty,
  query,
  invoices,
  search,
  onSearchChange,
  onOpen,
  showPaidDate,
}: FleetInvoicesProps) {
  return (
    <div>
      <PageHeader title={title} />
      <section className="overflow-clip rounded-xl border border-slate-200 bg-white">
        <SearchField
          label="Search invoices"
          placeholder="Invoice number or notes"
          value={search}
          onChange={onSearchChange}
        />
        <QueryState
          query={query}
          what="your invoices"
          isEmpty={invoices.length === 0}
          empty={
            search.trim() ? (
              <>
                <p>No invoices match “{search}”.</p>
                <Button onClick={() => onSearchChange('')} className="mt-3">
                  Clear search
                </Button>
              </>
            ) : (
              empty
            )
          }
        >
          <InvoiceList invoices={invoices} onOpen={onOpen} showPaidDate={showPaidDate} />
        </QueryState>
      </section>
    </div>
  );
}
