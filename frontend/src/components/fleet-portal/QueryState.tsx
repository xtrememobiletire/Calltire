import type { ReactNode } from 'react';
import Button from '../ui/Button';

interface QueryStateProps {
  query: { isPending: boolean; isError: boolean; data: unknown; refetch: () => unknown };
  /** Completes "Could not load ...". */
  what: string;
  isEmpty?: boolean;
  empty?: ReactNode;
  children: ReactNode;
}

/** Shows the list, or why there is none: loading, failed or empty. */
export default function QueryState({ query, what, isEmpty = false, empty, children }: QueryStateProps) {
  if (query.isPending) return <Message>Loading…</Message>;
  if (query.isError && query.data === undefined) {
    return (
      <Message>
        <p>Could not load {what}. Check your connection and try again.</p>
        <Button onClick={() => query.refetch()} className="mt-3">
          Try again
        </Button>
      </Message>
    );
  }
  if (isEmpty) return <Message>{empty}</Message>;
  return children;
}

function Message({ children }: { children: ReactNode }) {
  return <div className="px-4 py-6 text-[13px] leading-5 text-slate-600 sm:px-5">{children}</div>;
}
