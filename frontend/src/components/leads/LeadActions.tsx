import { MessageSquare, Phone, StickyNote, XCircle } from 'lucide-react';
import { canPerformPipelineAction, type LeadPoolTab } from '../../config/pipelineAccessConfig';
import type { DisqualificationReason, Lead } from '../../services/leadService';
import Button from '../ui/Button';

export interface LeadHandlers {
  onCall: (lead: Lead) => void;
  onWhatsApp: (lead: Lead) => void;
  onLogOutcome: (lead: Lead) => void;
  onDisqualify: (lead: Lead, reason: DisqualificationReason) => void;
  onReactivate: (id: string) => void;
  onConvert: (lead: Lead) => void;
  onBookTrial: (lead: Lead) => void;
  onSendForApproval: (id: string) => void;
  onEditNote: (lead: Lead, text: string) => void;
  onReassign: (id: string, agentId: string | null) => void;
  onClaim: (id: string) => void;
}

export interface LeadPermissions {
  role?: string;
  isAdminOrGm: boolean;
  isDispatcher: boolean;
}

interface LeadActionsProps extends Omit<LeadPermissions, 'isDispatcher'> {
  lead: Lead;
  pool: LeadPoolTab;
  handlers: LeadHandlers;
  isReactivating: boolean;
}

const ICON = 'size-4';

/** What can be done with a lead in the given list. */
export default function LeadActions({ lead, pool, role, isAdminOrGm, handlers, isReactivating }: LeadActionsProps) {
  const isConverted = lead.stage === 'CONVERTED';
  const isDisqualified = lead.stage === 'DISQUALIFIED';

  if (pool === 'converted') {
    return (
      <a
        href={`/fleets?search=${encodeURIComponent(lead.resultingFleet?.fleetCode || lead.companyName)}`}
        className="btn-secondary btn-sm max-sm:min-h-11"
      >
        Open fleet
      </a>
    );
  }

  const reactivate = (
    <Button
      size="sm"
      title="Puts the lead back in the calling queue"
      disabled={isReactivating}
      onClick={() => handlers.onReactivate(lead.id)}
    >
      Reactivate
    </Button>
  );

  if (pool === 'disqualified') {
    return <div className="flex max-sm:[&>button]:min-h-11 @min-[60rem]:justify-end">{reactivate}</div>;
  }

  const can = (action: Parameters<typeof canPerformPipelineAction>[1]) => canPerformPipelineAction(role, action);
  const canConvert = pool === 'all' ? isAdminOrGm && !isConverted : pool === 'approval' && can('CONVERT_FLEET');
  const canDisqualify = pool === 'all' ? !isDisqualified : pool === 'unassigned' || can('DISQUALIFY_LEAD');

  return (
    <div className="flex flex-wrap items-center gap-1.5 max-sm:[&>.btn-icon]:w-11 max-sm:[&>button]:min-h-11 @min-[60rem]:justify-end">
      <Button size="sm" onClick={() => handlers.onLogOutcome(lead)}>
        Log outcome
      </Button>
      {canConvert && (
        <Button size="sm" onClick={() => handlers.onConvert(lead)}>
          Convert to fleet
        </Button>
      )}
      {pool === 'dispatcher' && can('BOOK_TRIAL_JOB') && (
        <Button size="sm" onClick={() => handlers.onBookTrial(lead)}>
          Book trial
        </Button>
      )}
      {pool === 'dispatcher' && can('ADVANCE_TO_GM_SIGNOFF') && (
        <Button
          size="sm"
          title="We can serve this fleet: send it to a manager for approval"
          onClick={() => handlers.onSendForApproval(lead.id)}
        >
          Send for approval
        </Button>
      )}
      {pool === 'all' && isDisqualified && reactivate}
      <Button
        variant="ghost"
        size="icon"
        title="Call and copy the number"
        aria-label={`Call ${lead.companyName}`}
        onClick={() => handlers.onCall(lead)}
      >
        <Phone className={ICON} />
      </Button>
      {pool !== 'unassigned' && (
        <Button
          variant="ghost"
          size="icon"
          title="WhatsApp"
          aria-label={`WhatsApp ${lead.companyName}`}
          onClick={() => handlers.onWhatsApp(lead)}
        >
          <MessageSquare className={ICON} />
        </Button>
      )}
      {pool === 'callbacks' && (
        <Button
          variant="ghost"
          size="icon"
          title="View and edit notes"
          aria-label={`Notes for ${lead.companyName}`}
          onClick={() => handlers.onEditNote(lead, lead.notes || '')}
        >
          <StickyNote className={ICON} />
        </Button>
      )}
      {canDisqualify && (
        <Button
          variant="ghost"
          size="icon"
          title="Disqualify"
          aria-label={`Disqualify ${lead.companyName}`}
          onClick={() => handlers.onDisqualify(lead, pool === 'dispatcher' ? 'OUT_OF_SERVICE_AREA' : 'NOT_INTERESTED')}
        >
          <XCircle className={ICON} />
        </Button>
      )}
    </div>
  );
}
