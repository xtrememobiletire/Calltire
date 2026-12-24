import type { ReactNode } from 'react';
import type { LeadPoolTab } from '../../config/pipelineAccessConfig';
import type { Lead } from '../../services/leadService';
import { cn } from '../../utils/cn';
import { formatDualPktAndCustomerTime, resolveLeadTimezone } from '../../utils/date';
import { cleanText } from '../../utils/displayFormatters';
import CopyPhone from '../jobs/CopyPhone';
import Button from '../ui/Button';
import Select from '../ui/Select';
import StatusDot from '../ui/StatusDot';
import LeadActions, { type LeadHandlers, type LeadPermissions } from './LeadActions';
import {
  isCallbackDue,
  leadStage,
  outcomeLabel,
  plural,
  readable,
  reasonLabel,
  regionName,
  shortDate,
  websiteUrl,
} from './leadDisplay';

interface LeadTableProps extends LeadPermissions {
  leads: Lead[];
  pool: LeadPoolTab;
  handlers: LeadHandlers;
  /** People a callback can be given to. */
  staffUsers: { id: string; fullName: string; role: string }[];
  isReactivating: boolean;
  isClaiming: boolean;
}

interface Column {
  title: string;
  cell: (lead: Lead, props: LeadTableProps) => ReactNode;
}

/** Shown between the company and contact columns and the actions. */
const COLUMNS: Record<LeadPoolTab, Column[]> = {
  unassigned: [
    { title: 'Batch', cell: (lead) => <Batch lead={lead} /> },
    { title: 'Added', cell: (lead) => <Added lead={lead} note={`Priority ${lead.priority}`} /> },
  ],
  assigned: [
    {
      title: 'Caller',
      cell: ({ assignedAgent }) => (assignedAgent ? <Main>{assignedAgent.fullName}</Main> : <None>No caller</None>),
    },
    {
      title: 'Last outcome',
      cell: ({ disposition }) => (disposition ? <Main>{outcomeLabel(disposition)}</Main> : <None>In the calling queue</None>),
    },
  ],
  callbacks: [
    { title: 'Call back', cell: (lead) => <CallbackTime lead={lead} /> },
    {
      title: 'Last caller',
      cell: (lead) => (
        <>
          {lead.lastCalledByVa ? <Main>{lead.lastCalledByVa.fullName}</Main> : <None>Not recorded</None>}
          <Line>{lead.uploadedBy && `Uploaded by ${lead.uploadedBy.fullName}`}</Line>
          <Line>{lead.batch?.batchName || 'No batch'}</Line>
        </>
      ),
    },
    { title: 'Assigned to', cell: (lead, props) => <CallbackOwner lead={lead} {...props} /> },
  ],
  dispatcher: [
    { title: 'Tires and vehicles', cell: (lead) => <Tires lead={lead} /> },
    { title: 'Trial job', cell: (lead) => <TrialJob lead={lead} /> },
    {
      title: 'Dispatch note',
      cell: (lead, { handlers }) => (
        <>
          <DispatchNote lead={lead} onEdit={handlers.onEditNote} />
          <Line>{lead.assignedDispatcher ? `Dispatcher: ${lead.assignedDispatcher.fullName}` : 'No dispatcher yet'}</Line>
          <Line>{lead.uploadedBy && `Uploaded by ${lead.uploadedBy.fullName}`}</Line>
        </>
      ),
    },
  ],
  approval: [
    { title: 'Trial job', cell: (lead) => <TrialJob lead={lead} /> },
    {
      title: 'Tires and dispatch note',
      cell: (lead) => (
        <>
          <Tires lead={lead} />
          <Line title={lead.dispatcherNotes ?? undefined}>{lead.dispatcherNotes}</Line>
        </>
      ),
    },
    { title: 'Added', cell: (lead) => <Added lead={lead} /> },
  ],
  converted: [
    {
      title: 'Fleet code',
      cell: ({ resultingFleet }) =>
        resultingFleet?.fleetCode ? <Main>{resultingFleet.fleetCode}</Main> : <None>No fleet account</None>,
    },
    { title: 'Last updated', cell: (lead) => <Main>{shortDate(lead.updatedAt)}</Main> },
  ],
  disqualified: [
    {
      title: 'Reason',
      cell: ({ disqualificationReason }) =>
        disqualificationReason ? <Main>{reasonLabel(disqualificationReason)}</Main> : <None>No reason recorded</None>,
    },
    {
      title: 'Notes',
      cell: (lead) => (
        <>
          {lead.disqualifiedNotes ? <p className="break-words">{lead.disqualifiedNotes}</p> : <None>No notes</None>}
          <Line>Last updated {shortDate(lead.updatedAt)}</Line>
        </>
      ),
    },
  ],
  all: [
    { title: 'Step', cell: (lead) => <Step lead={lead} /> },
    { title: 'Assigned to', cell: (lead) => <Owner lead={lead} /> },
    { title: 'Batch', cell: (lead) => <Batch lead={lead} note={`Added ${shortDate(lead.createdAt)}`} /> },
  ],
};

const HEAD = 'px-3 py-2.5 text-xs font-medium text-slate-500 first:pl-5 last:pr-5';
const CELL = 'px-3 py-3.5 first:pl-5 last:pr-5';

/** Leads of one list: cards when the space is narrow, a table when it is wide. */
export default function LeadTable(props: LeadTableProps) {
  const { leads, pool, handlers, role, isAdminOrGm, isReactivating } = props;
  const columns = COLUMNS[pool];
  const actions = (lead: Lead) => (
    <LeadActions
      lead={lead}
      pool={pool}
      handlers={handlers}
      role={role}
      isAdminOrGm={isAdminOrGm}
      isReactivating={isReactivating}
    />
  );

  return (
    <div className="@container text-[13px] leading-5 text-slate-600">
      <ul className="divide-y divide-slate-100 @min-[60rem]:hidden">
        {leads.map((lead) => (
          <li key={lead.id} className="space-y-3 px-4 py-4 sm:px-5">
            <Company lead={lead} />
            <dl className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-3 gap-y-2">
              <dt className="text-slate-500">Contact</dt>
              <dd>
                <Contact lead={lead} />
              </dd>
              {columns.map(({ title, cell }) => (
                <div key={title} className="contents">
                  <dt className="text-slate-500">{title}</dt>
                  <dd className="min-w-0">{cell(lead, props)}</dd>
                </div>
              ))}
            </dl>
            {actions(lead)}
          </li>
        ))}
      </ul>

      <table className="hidden w-full table-fixed border-collapse text-left @min-[60rem]:table">
        <thead>
          <tr className="border-b border-slate-200">
            <th className={HEAD}>Company</th>
            <th className={HEAD}>Contact</th>
            {columns.map(({ title }) => (
              <th key={title} className={HEAD}>
                {title}
              </th>
            ))}
            <th className={cn(HEAD, 'w-68 text-right')}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {leads.map((lead) => (
            <tr key={lead.id} className="align-top transition-colors hover:bg-slate-50">
              <td className={CELL}>
                <Company lead={lead} />
              </td>
              <td className={CELL}>
                <Contact lead={lead} />
              </td>
              {columns.map(({ title, cell }) => (
                <td key={title} className={CELL}>
                  {cell(lead, props)}
                </td>
              ))}
              <td className={cn(CELL, 'text-right')}>{actions(lead)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Main({ children }: { children: ReactNode }) {
  return <p className="break-words font-medium text-slate-900">{children}</p>;
}

function None({ children }: { children: ReactNode }) {
  return <p className="text-slate-500">{children}</p>;
}

function Line({ title, children }: { title?: string; children: ReactNode }) {
  if (!children) return null;
  return (
    <p className="line-clamp-2 break-words text-xs leading-4.5 text-slate-500" title={title}>
      {children}
    </p>
  );
}

function Company({ lead }: { lead: Lead }) {
  return (
    <div className="min-w-0">
      <p className="break-words text-sm font-semibold leading-5 text-slate-900">{cleanText(lead.companyName)}</p>
      <Line>
        {lead.numberOfUnits ? plural(lead.numberOfUnits, 'unit') : 'Units not recorded'} · {regionName(lead.countryCode)}
      </Line>
      {lead.website && (
        <a
          href={websiteUrl(lead.website)}
          target="_blank"
          rel="noreferrer"
          className="text-xs leading-4.5 text-slate-600 underline underline-offset-2 hover:text-slate-900"
        >
          Website
        </a>
      )}
    </div>
  );
}

function Contact({ lead }: { lead: Lead }) {
  return (
    <div className="min-w-0">
      <Main>{lead.contactPerson}</Main>
      {lead.phone && <CopyPhone phone={lead.phone} />}
      {lead.altPhone && (
        <Line>
          Other <CopyPhone phone={lead.altPhone} />
        </Line>
      )}
      <Line>{lead.fleetManager && `Fleet manager: ${lead.fleetManager}`}</Line>
      <Line>{lead.ceoOwnerName && `Owner: ${lead.ceoOwnerName}`}</Line>
      <Line>{lead.email}</Line>
      <Line>{lead.poaEmail && `Billing: ${lead.poaEmail}`}</Line>
    </div>
  );
}

function Batch({ lead, note }: { lead: Lead; note?: string }) {
  return (
    <>
      {lead.batch?.batchName ? <Main>{lead.batch.batchName}</Main> : <None>No batch</None>}
      <Line>{note}</Line>
    </>
  );
}

function Added({ lead, note }: { lead: Lead; note?: string }) {
  return (
    <>
      <Main>{shortDate(lead.createdAt)}</Main>
      <Line>{note}</Line>
    </>
  );
}

function Tires({ lead }: { lead: Lead }) {
  return (
    <>
      {lead.commonTireSizes ? <Main>{lead.commonTireSizes}</Main> : <None>No tire sizes</None>}
      <Line>{lead.vehicleTypes}</Line>
    </>
  );
}

function TrialJob({ lead }: { lead: Lead }) {
  const trial = lead.testServices?.[0];
  if (!trial) return <None>No trial job</None>;
  return (
    <>
      <Main>{trial.jobCode}</Main>
      <StatusDot status={trial.status} className="text-xs leading-4.5" />
      <Line>{trial.driver?.fullName}</Line>
    </>
  );
}

function DispatchNote({ lead, onEdit }: { lead: Lead; onEdit: LeadHandlers['onEditNote'] }) {
  if (!lead.dispatcherNotes) {
    return (
      <Button size="sm" className="max-sm:min-h-11" onClick={() => onEdit(lead, '')}>
        Add note
      </Button>
    );
  }
  return (
    <>
      <p className="line-clamp-3 break-words" title={lead.dispatcherNotes}>
        {lead.dispatcherNotes}
      </p>
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2.5 max-sm:min-h-11"
        onClick={() => onEdit(lead, lead.dispatcherNotes || '')}
      >
        Edit note
      </Button>
    </>
  );
}

function CallbackTime({ lead }: { lead: Lead }) {
  const { customerLabel, pktLabel } = formatDualPktAndCustomerTime(lead.callbackDate, resolveLeadTimezone(lead));
  const isDue = isCallbackDue(lead);
  return (
    <>
      <p className={cn('font-medium', isDue ? 'text-red-700' : 'text-slate-900')}>{customerLabel}</p>
      <Line title="Pakistan shift time">{pktLabel}</Line>
      {isDue && <p className="text-xs font-medium leading-4.5 text-red-700">Overdue</p>}
    </>
  );
}

/** Managers give a callback to anyone. Callers can claim one that is due and has no owner. */
function CallbackOwner({ lead, isAdminOrGm, isDispatcher, staffUsers, handlers, isClaiming }: LeadTableProps & { lead: Lead }) {
  if (isAdminOrGm || isDispatcher) {
    return (
      <Select
        aria-label={`Caller for ${lead.companyName}`}
        value={lead.assignedAgent?.id || ''}
        onChange={(e) => handlers.onReassign(lead.id, e.target.value || null)}
      >
        <option value="">Nobody</option>
        {staffUsers.map((u) => (
          <option key={u.id} value={u.id}>
            {u.fullName} ({readable(u.role)})
          </option>
        ))}
      </Select>
    );
  }
  if (lead.assignedAgent) return <Main>{lead.assignedAgent.fullName}</Main>;
  return (
    <>
      <None>Nobody</None>
      {isCallbackDue(lead) && (
        <Button size="sm" className="mt-1 max-sm:min-h-11" disabled={isClaiming} onClick={() => handlers.onClaim(lead.id)}>
          Claim
        </Button>
      )}
    </>
  );
}

function Step({ lead }: { lead: Lead }) {
  const { label, dot } = leadStage(lead.stage);
  return (
    <>
      <StatusDot status={dot} label={label} />
      <Line>{lead.disposition && `Last outcome: ${outcomeLabel(lead.disposition)}`}</Line>
      <Line>
        {lead.callbackDate &&
          `${lead.callbackDay || 'Callback'}: ${lead.callbackTime || new Date(lead.callbackDate).toLocaleDateString()}`}
      </Line>
      <Line>{lead.stage === 'DISQUALIFIED' && lead.disqualificationReason && reasonLabel(lead.disqualificationReason)}</Line>
    </>
  );
}

function Owner({ lead }: { lead: Lead }) {
  const owner = lead.assignedAgent ?? lead.assignedDispatcher;
  return (
    <>
      {owner ? <Main>{owner.fullName}</Main> : <None>Nobody</None>}
      {owner && <Line>{lead.assignedAgent ? 'Caller' : 'Dispatcher'}</Line>}
      <Line>{lead.uploadedBy && `Uploaded by ${lead.uploadedBy.fullName}`}</Line>
    </>
  );
}
