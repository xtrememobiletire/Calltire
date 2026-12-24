import type { UseQueryResult } from '@tanstack/react-query';
import Button from '../ui/Button';
import PageHeader from '../ui/PageHeader';
import Panel from '../ui/Panel';
import QueryState from './QueryState';
import RequestList from './RequestList';
import { TOUCH, isOpenRequest, type PortalJob } from './portalDisplay';

interface FleetRequestsProps {
  query: UseQueryResult<any>;
  jobs: PortalJob[];
  accountPhone: string;
  onRequestService: () => void;
}

export default function FleetRequests({ query, jobs, accountPhone, onRequestService }: FleetRequestsProps) {
  const openJobs = jobs.filter(isOpenRequest);
  const pastJobs = jobs.filter((job) => !isOpenRequest(job));

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Service requests"
        className="mb-0 sm:mb-0"
        actions={
          <Button variant="primary" onClick={onRequestService} className={`${TOUCH} max-sm:w-full`}>
            Request service
          </Button>
        }
      />
      <Panel title="Open" count={query.data ? openJobs.length : undefined}>
        <QueryState query={query} what="your requests" isEmpty={openJobs.length === 0} empty="You have no open requests.">
          <RequestList jobs={openJobs} accountPhone={accountPhone} />
        </QueryState>
      </Panel>
      <Panel title="Past" count={query.data ? pastJobs.length : undefined}>
        <QueryState query={query} what="your requests" isEmpty={pastJobs.length === 0} empty="No past requests yet.">
          <RequestList jobs={pastJobs} accountPhone={accountPhone} />
        </QueryState>
      </Panel>
    </div>
  );
}
