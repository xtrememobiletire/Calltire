import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, RefreshCw, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import CallbacksDue from '../components/leads/CallbacksDue';
import ConvertFleetModal from '../components/leads/ConvertFleetModal';
import DispatchNoteModal from '../components/leads/DispatchNoteModal';
import DispositionModal from '../components/leads/DispositionModal';
import DisqualifyModal from '../components/leads/DisqualifyModal';
import FleetLoginModal, { type FleetLogin } from '../components/leads/FleetLoginModal';
import type { LeadHandlers } from '../components/leads/LeadActions';
import LeadCommandCenter from '../components/leads/LeadCommandCenter';
import LeadList from '../components/leads/LeadList';
import LeadTable from '../components/leads/LeadTable';
import ListMessage, { LoadingRows } from '../components/leads/ListMessage';
import ManagementBatchDashboard from '../components/leads/ManagementBatchDashboard';
import ReviveBatchModal from '../components/leads/ReviveBatchModal';
import TrialServiceModal from '../components/leads/TrialServiceModal';
import UploadSpreadsheetModal from '../components/leads/UploadSpreadsheetModal';
import VaBatchHub from '../components/leads/VaBatchHub';
import VaFocusCard from '../components/leads/VaFocusCard';
import { POOL_LABELS, plural, regionName } from '../components/leads/leadDisplay';
import Button from '../components/ui/Button';
import PageHeader from '../components/ui/PageHeader';
import Select from '../components/ui/Select';
import StatusDot from '../components/ui/StatusDot';
import Tabs from '../components/ui/Tabs';
import { getAllowedPipelineTabs, type LeadPoolTab } from '../config/pipelineAccessConfig';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';
import { leadService, type DisqualificationReason, type Lead, type LeadStage } from '../services/leadService';
import { userService } from '../services/userService';
import { cleanText } from '../utils/displayFormatters';

type CallbackFilter = 'ALL' | 'UNASSIGNED_DUE' | 'UNASSIGNED_UPCOMING' | 'ASSIGNED';

export default function Leads() {
  const { country } = useTenant();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const isVa = user?.role === 'VIRTUAL_ASSISTANT';
  const isAgent = user?.role === 'CALL_AGENT';
  const isDispatcher = user?.role === 'DISPATCHER';
  const isCaller = isVa || isAgent;
  const isAdminOrGm = ['ADMIN', 'GENERAL_MANAGER', 'DEVELOPER', 'LEAD_MANAGER', 'SUPER_ADMIN'].includes(user?.role || '');

  const [activeTab, setActiveTab] = useState<LeadPoolTab>('unassigned');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const handleTabChange = (tab: LeadPoolTab) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  // Reset page when region changes
  useEffect(() => {
    setCurrentPage(1);
  }, [country]);

  const [selectedDispositionLead, setSelectedDispositionLead] = useState<Lead | null>(null);
  const [testServiceLead, setTestServiceLead] = useState<Lead | null>(null);
  const [disqualifying, setDisqualifying] = useState<{ lead: Lead; reason: DisqualificationReason } | null>(null);
  const [convertingLead, setConvertingLead] = useState<Lead | null>(null);
  const [newFleetCredentials, setNewFleetCredentials] = useState<FleetLogin | null>(null);
  const [editingNote, setEditingNote] = useState<{ lead: Lead; text: string } | null>(null);
  const [search, setSearch] = useState('');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [vaInSession, setVaInSession] = useState(false);
  const [batchToRevive, setBatchToRevive] = useState<any | null>(null);

  // Managers and dispatchers: the batches, the leads of one batch, or every lead
  const [managementViewMode, setManagementViewMode] = useState<'BATCHES' | 'DRILLDOWN' | 'GLOBAL'>('BATCHES');
  const [inspectedBatchId, setInspectedBatchId] = useState<string | null>(null);

  const [agentWorkflowMode, setAgentWorkflowMode] = useState<'COLD_OUTREACH' | 'CALLBACKS'>('COLD_OUTREACH');

  const [callbackSubFilter, setCallbackSubFilter] = useState<CallbackFilter>('ALL');

  const { data: availableBatches = [], isLoading: isLoadingVaBatches, isError: isVaBatchesError, refetch: refetchBatches } = useQuery({
    queryKey: ['available-batches-va'],
    queryFn: () => leadService.getAvailableBatchesForVa(),
    enabled: isCaller,
    refetchInterval: 30000,
  });

  const { data: managementBatches = [], isLoading: isLoadingBatches, isError: isBatchesError, refetch: refetchBatchesMgmt } = useQuery({
    queryKey: ['management-batches'],
    queryFn: () => leadService.getBatches(),
    enabled: isAdminOrGm || isDispatcher,
  });

  const inspectedBatch = managementBatches.find((b: any) => b.id === inspectedBatchId) || null;

  const { data: staffUsers = [] } = useQuery({
    queryKey: ['staff-users', country],
    queryFn: () => userService.getStaffUsers(),
    enabled: isAdminOrGm || isDispatcher,
  });

  // One lead at a time. Fetching it also assigns the next lead when the caller has none.
  const { data: queueResponse, isLoading: isLoadingQueue, isError: isQueueError, refetch: refetchQueue } = useQuery({
    queryKey: ['agent-queue', country, selectedBatchId],
    queryFn: () => leadService.getAgentQueue(country, selectedBatchId || undefined),
    enabled: isCaller && (vaInSession || agentWorkflowMode === 'CALLBACKS'),
  });

  const queueData = queueResponse || {
    leads: [],
    scheduledCallbacks: [],
    activeCount: 0,
    maxCapacity: 1,
    unassignedPoolCount: 0,
  };

  const { data: leadsResponse, isLoading: isLoadingLeads, isError: isLeadsError, refetch: refetchLeads } = useQuery({
    queryKey: ['leads', country, activeTab, search, currentPage, pageSize, inspectedBatchId, managementViewMode],
    queryFn: () => leadService.getLeads({
      countryCode: managementViewMode === 'GLOBAL' ? undefined : (inspectedBatch?.countryCode || country),
      batchId: inspectedBatchId || undefined,
      pool: activeTab,
      search: search || undefined,
      page: currentPage,
      limit: pageSize,
    }),
    enabled: managementViewMode === 'DRILLDOWN' || managementViewMode === 'GLOBAL' || !isAdminOrGm || agentWorkflowMode === 'CALLBACKS',
  });

  const tabLeads: Lead[] = leadsResponse?.data || [];
  const pagination = leadsResponse?.pagination || {
    total: tabLeads.length,
    page: currentPage,
    limit: pageSize,
    totalPages: Math.max(1, Math.ceil((tabLeads.length || 1) / pageSize)),
  };

  const callbackCounts = useMemo(() => {
    const all = tabLeads.length;
    const now = new Date();
    const unassignedDue = tabLeads.filter(
      (l) => !l.assignedAgent && l.callbackDate && new Date(l.callbackDate) <= now
    ).length;
    const unassignedUpcoming = tabLeads.filter(
      (l) => !l.assignedAgent && (!l.callbackDate || new Date(l.callbackDate) > now)
    ).length;
    const assigned = tabLeads.filter((l) => !!l.assignedAgent).length;
    return { all, unassignedDue, unassignedUpcoming, assigned };
  }, [tabLeads]);

  const filteredCallbackLeads = useMemo(() => {
    if (activeTab !== 'callbacks') return tabLeads;
    const now = new Date();

    // Regular agents / VAs: show callbacks assigned to them + unassigned due callbacks they can claim
    if (!isAdminOrGm && !isDispatcher) {
      return tabLeads.filter(
        (l) => l.assignedAgentId === user?.id || (!l.assignedAgentId && l.callbackDate && new Date(l.callbackDate) <= now)
      );
    }

    if (callbackSubFilter === 'UNASSIGNED_DUE') {
      return tabLeads.filter(
        (l) => !l.assignedAgent && l.callbackDate && new Date(l.callbackDate) <= now
      );
    }
    if (callbackSubFilter === 'UNASSIGNED_UPCOMING') {
      return tabLeads.filter(
        (l) => !l.assignedAgent && (!l.callbackDate || new Date(l.callbackDate) > now)
      );
    }
    if (callbackSubFilter === 'ASSIGNED') {
      return tabLeads.filter((l) => !!l.assignedAgent);
    }
    return tabLeads;
  }, [tabLeads, activeTab, callbackSubFilter, isAdminOrGm, isDispatcher, user?.id]);

  const startBatchByIdMutation = useMutation({
    mutationFn: (id: string) => leadService.startBatchById(id),
    onSuccess: () => {
      toast.success('Batch started');
      queryClient.invalidateQueries({ queryKey: ['management-batches'] });
      queryClient.invalidateQueries({ queryKey: ['available-batches-va'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['agent-queue'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Could not start the batch. Try again.');
    },
  });

  const closeBatchMutation = useMutation({
    mutationFn: (id: string) => leadService.closeBatch(id),
    onSuccess: () => {
      toast.success('Batch closed');
      queryClient.invalidateQueries({ queryKey: ['management-batches'] });
      queryClient.invalidateQueries({ queryKey: ['available-batches-va'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['agent-queue'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Could not close the batch. Try again.');
    },
  });

  const distributeMutation = useMutation({
    mutationFn: () => leadService.distributeLeads({ countryCode: country }),
    onSuccess: (data: any) => {
      toast.success(`${plural(data?.totalDistributed || 0, 'lead')} handed out`);
      queryClient.invalidateQueries({ queryKey: ['agent-queue'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Could not hand out the leads. Try again.');
    },
  });

  const dispositionMutation = useMutation({
    mutationFn: (params: { 
      id: string; 
      disposition: string; 
      notes?: string; 
      callbackData?: any; 
      callbackDate?: string;
      callbackDay?: string;
      callbackTime?: string;
      callbackTimezone?: string;
      disqualificationReason?: string;
    }) => {
      const { id, disposition, notes, callbackData, ...rest } = params;
      const combinedCallback = {
        ...(callbackData || {}),
        ...(rest.callbackDate ? { callbackDate: rest.callbackDate } : {}),
        ...(rest.callbackDay ? { callbackDay: rest.callbackDay } : {}),
        ...(rest.callbackTime ? { callbackTime: rest.callbackTime } : {}),
        ...(rest.callbackTimezone ? { callbackTimezone: rest.callbackTimezone } : {}),
        ...(rest.disqualificationReason ? { disqualificationReason: rest.disqualificationReason } : {}),
      };
      return leadService.setDisposition(id, disposition, notes, combinedCallback);
    },
    onSuccess: async () => {
      toast.success('Outcome saved');
      setSelectedDispositionLead(null);
      queryClient.invalidateQueries({ queryKey: ['agent-queue'] });
      queryClient.invalidateQueries({ queryKey: ['available-batches-va'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['management-batches'] });
      queryClient.invalidateQueries({ queryKey: ['lead-stats'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Could not save the outcome. Try again.');
    },
  });

  const reassignMutation = useMutation({
    mutationFn: ({ id, assignedAgentId }: { id: string; assignedAgentId: string | null }) =>
      leadService.updateLead(id, { assignedAgentId } as any),
    onSuccess: () => {
      toast.success('Callback assigned');
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['lead-stats'] });
      queryClient.invalidateQueries({ queryKey: ['agent-queue'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Could not change who has this callback. Try again.');
    },
  });

  const claimCallbackMutation = useMutation({
    mutationFn: (id: string) => leadService.claimCallbackLead(id),
    onSuccess: () => {
      toast.success('Callback claimed. It is now yours.');
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['agent-queue'] });
      queryClient.invalidateQueries({ queryKey: ['lead-stats'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Could not claim the callback. Try again.');
    },
  });

  const advanceStageMutation = useMutation({
    mutationFn: ({ id, stage, notes }: { id: string; stage: LeadStage; notes?: string }) =>
      leadService.advanceStage(id, { stage, notes }),
    onSuccess: () => {
      toast.success('Sent for approval');
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['agent-queue'] });
      queryClient.invalidateQueries({ queryKey: ['management-batches'] });
      queryClient.invalidateQueries({ queryKey: ['lead-stats'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Could not send the lead for approval. Try again.');
    },
  });

  const disqualifyMutation = useMutation({
    mutationFn: ({ id, reason, notes }: { id: string; reason: DisqualificationReason; notes?: string }) =>
      leadService.disqualifyLead(id, reason, notes),
    onSuccess: () => {
      toast.success('Lead disqualified');
      setDisqualifying(null);
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['agent-queue'] });
      queryClient.invalidateQueries({ queryKey: ['management-batches'] });
      queryClient.invalidateQueries({ queryKey: ['lead-stats'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Could not disqualify the lead. Try again.');
    },
  });

  const createTestServiceMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => leadService.createTestService(id, data),
    onSuccess: () => {
      toast.success('Trial job booked');
      setTestServiceLead(null);
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['management-batches'] });
      queryClient.invalidateQueries({ queryKey: ['lead-stats'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Could not book the trial job. Try again.');
    },
  });

  const reactivateMutation = useMutation({
    mutationFn: (id: string) => leadService.reactivateLead(id),
    onSuccess: () => {
      toast.success('Lead reactivated');
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['agent-queue'] });
      queryClient.invalidateQueries({ queryKey: ['management-batches'] });
      queryClient.invalidateQueries({ queryKey: ['lead-stats'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Could not reactivate the lead. Try again.');
    },
  });

  const convertMutation = useMutation({
    mutationFn: ({ id, customFleetCode, extraData }: { id: string; customFleetCode?: string; extraData?: any }) =>
      leadService.convertToFleet(id, customFleetCode, extraData),
    onSuccess: (data: any) => {
      toast.success('Fleet account created');
      setConvertingLead(null);
      if (data?.tempCredentials?.email) {
        setNewFleetCredentials({
          email: data.tempCredentials.email,
          tempPassword: data.tempCredentials.tempPassword,
          fleetCode: data.fleet?.fleetCode,
          companyName: data.fleet?.name || data.fleet?.companyName,
        });
      }
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['fleets'] });
      queryClient.invalidateQueries({ queryKey: ['management-batches'] });
      queryClient.invalidateQueries({ queryKey: ['lead-stats'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Could not convert the lead. Try again.');
    },
  });

  const updateDispatcherNotesMutation = useMutation({
    mutationFn: ({ id, dispatcherNotes }: { id: string; dispatcherNotes: string }) =>
      leadService.updateLead(id, { dispatcherNotes } as any),
    onSuccess: () => {
      toast.success('Note saved');
      setEditingNote(null);
      queryClient.invalidateQueries({ queryKey: ['leads'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Could not save the note. Try again.');
    },
  });

  const handleCallLead = (lead: Lead) => {
    const cleanPhone = lead.phone?.replace(/[^0-9+]/g, '') || lead.phone;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(cleanPhone);
      toast.success(`${cleanPhone} copied`);
    }
    window.open(`tel:${cleanPhone}`, '_self');
    setSelectedDispositionLead(lead);
  };

  const handleWhatsAppChat = (lead: Lead) => {
    const cleanPhone = lead.phone.replace(/[^0-9]/g, '');
    const message = encodeURIComponent(
      `Hi ${lead.contactPerson}, this is CALL TIRE Inc. dispatch team regarding fleet tire servicing for ${cleanText(lead.companyName)}. Please find our commercial agreement details here.`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${message}`, '_blank');
  };

  const handlers: LeadHandlers = {
    onCall: handleCallLead,
    onWhatsApp: handleWhatsAppChat,
    onLogOutcome: setSelectedDispositionLead,
    onDisqualify: (lead, reason) => setDisqualifying({ lead, reason }),
    onReactivate: (id) => reactivateMutation.mutate(id),
    onConvert: setConvertingLead,
    onBookTrial: setTestServiceLead,
    onSendForApproval: (id) => advanceStageMutation.mutate({ id, stage: 'ADMIN_APPROVAL' }),
    onEditNote: (lead, text) => setEditingNote({ lead, text }),
    onReassign: (id, assignedAgentId) => reassignMutation.mutate({ id, assignedAgentId }),
    onClaim: (id) => claimCallbackMutation.mutate(id),
  };

  const isManager = isAdminOrGm || isDispatcher;
  const isColdCalling = isCaller && agentWorkflowMode === 'COLD_OUTREACH';

  const leadList = (
    <LeadList
      search={search}
      onSearchChange={setSearch}
      filters={
        activeTab === 'callbacks' &&
        isManager && (
          <Select
            aria-label="Callbacks to show"
            value={callbackSubFilter}
            onChange={(e) => setCallbackSubFilter(e.target.value as CallbackFilter)}
            className="sm:w-64"
          >
            <option value="ALL">All on this page ({callbackCounts.all})</option>
            <option value="UNASSIGNED_DUE">Due, nobody assigned ({callbackCounts.unassignedDue})</option>
            <option value="UNASSIGNED_UPCOMING">Later, nobody assigned ({callbackCounts.unassignedUpcoming})</option>
            <option value="ASSIGNED">Assigned ({callbackCounts.assigned})</option>
          </Select>
        )
      }
      isLoading={isLoadingLeads}
      isError={isLeadsError && !leadsResponse}
      isEmpty={filteredCallbackLeads.length === 0}
      onRetry={refetchLeads}
      pagination={pagination}
      currentPage={currentPage}
      onPageChange={setCurrentPage}
      pageSize={pageSize}
      onPageSizeChange={(size) => {
        setPageSize(size);
        setCurrentPage(1);
      }}
    >
      <LeadTable
        leads={filteredCallbackLeads}
        pool={activeTab}
        handlers={handlers}
        staffUsers={staffUsers}
        role={user?.role}
        isAdminOrGm={isAdminOrGm}
        isDispatcher={isDispatcher}
        isReactivating={reactivateMutation.isPending}
        isClaiming={claimCallbackMutation.isPending}
      />
    </LeadList>
  );

  const callingSession = (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-slate-200 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="break-words text-[13px] font-medium leading-5 text-slate-900">
            {selectedBatchId
              ? availableBatches.find((b) => b.id === selectedBatchId)?.batchName || 'Selected batch'
              : 'Any active batch'}
          </p>
          {queueResponse && (
            <p className="text-xs leading-4.5 tabular-nums text-slate-500">
              {queueData.unassignedPoolCount > 0
                ? `${plural(queueData.unassignedPoolCount, 'lead')} waiting`
                : 'No leads waiting. Change batch to keep calling.'}
            </p>
          )}
        </div>
        <Button
          className="max-sm:min-h-11"
          onClick={() => {
            setVaInSession(false);
            setSelectedBatchId(null);
          }}
        >
          Change batch
        </Button>
      </div>

      {isLoadingQueue ? (
        <LoadingRows label="Loading your lead" />
      ) : isQueueError && !queueResponse ? (
        <ListMessage title="Could not load your lead" text="Check your connection, then try again.">
          <Button onClick={() => refetchQueue()}>Try again</Button>
        </ListMessage>
      ) : (
        <VaFocusCard
          lead={queueData.leads[0]}
          onDisposition={(params) => dispositionMutation.mutate(params)}
          onOpenDispositionModal={setSelectedDispositionLead}
          isSubmitting={dispositionMutation.isPending}
          onRefreshQueue={async () => {
            try {
              await leadService.claimNextLead(country, selectedBatchId || undefined);
            } catch {}
            refetchQueue();
            refetchBatches();
          }}
        />
      )}
    </>
  );

  return (
    <div>
      {!isManager ? (
        <>
          <PageHeader
            title="Leads"
            actions={
              <div className="flex items-center gap-2">
                <Button
                  title={isColdCalling ? 'Refresh your queue' : 'Refresh the list'}
                  aria-label={isColdCalling ? 'Refresh your queue' : 'Refresh the list'}
                  className="w-9 px-0"
                  onClick={() => {
                    if (isColdCalling) {
                      refetchQueue();
                      refetchBatches();
                    } else {
                      refetchLeads();
                    }
                  }}
                >
                  <RefreshCw size={16} className={(isColdCalling ? isLoadingQueue : isLoadingLeads) ? 'animate-spin' : ''} />
                </Button>
                {isColdCalling && (
                  <Button onClick={() => setIsUploadModalOpen(true)}>
                    <UploadCloud size={16} />
                    <span>Upload leads</span>
                  </Button>
                )}
              </div>
            }
          />

          <div className="space-y-4">
            <div className="overflow-clip rounded-xl border border-slate-200 bg-white">
              <Tabs
                items={[
                  { id: 'COLD_OUTREACH', label: 'Cold calls' },
                  { id: 'CALLBACKS', label: 'My callbacks', count: queueData.scheduledCallbacks?.length || undefined },
                ]}
                value={agentWorkflowMode}
                onChange={(mode) => {
                  setAgentWorkflowMode(mode);
                  if (mode === 'CALLBACKS') handleTabChange('callbacks');
                }}
              />
              {!isColdCalling ? (
                leadList
              ) : vaInSession ? (
                callingSession
              ) : (
                <VaBatchHub
                  batches={availableBatches}
                  isLoading={isLoadingVaBatches}
                  isError={isVaBatchesError && availableBatches.length === 0}
                  onSelectBatch={(batchId) => {
                    setSelectedBatchId(batchId);
                    setVaInSession(true);
                  }}
                  onRefresh={refetchBatches}
                />
              )}
            </div>

            {isColdCalling && vaInSession && queueData.scheduledCallbacks?.length > 0 && (
              <CallbacksDue
                callbacks={queueData.scheduledCallbacks}
                onCall={handleCallLead}
                onLogOutcome={setSelectedDispositionLead}
              />
            )}
          </div>
        </>
      ) : managementViewMode === 'BATCHES' ? (
        <ManagementBatchDashboard
          batches={managementBatches}
          onOpenUpload={() => setIsUploadModalOpen(true)}
          isLoading={isLoadingBatches}
          isError={isBatchesError && managementBatches.length === 0}
          onInspectBatch={(batchId: string) => {
            setInspectedBatchId(batchId);
            setManagementViewMode('DRILLDOWN');
            handleTabChange('unassigned');
          }}
          onOpenGlobalLedger={() => {
            setInspectedBatchId(null);
            setManagementViewMode('GLOBAL');
            handleTabChange('all');
          }}
          onStartBatch={(id) => startBatchByIdMutation.mutate(id)}
          onCloseBatch={(id) => closeBatchMutation.mutate(id)}
          onDistributeBatch={isAdminOrGm ? () => distributeMutation.mutate() : undefined}
          onReviveBatch={setBatchToRevive}
          onRefresh={refetchBatchesMgmt}
          isAdmin={isAdminOrGm}
        />
      ) : (
        <>
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2.5 mb-1 max-sm:min-h-11"
            onClick={() => {
              setManagementViewMode('BATCHES');
              setInspectedBatchId(null);
            }}
          >
            <ArrowLeft className="size-4" />
            <span>Lead batches</span>
          </Button>
          <PageHeader
            title={managementViewMode === 'DRILLDOWN' ? inspectedBatch?.batchName || 'Batch' : 'All leads'}
            badge={managementViewMode === 'DRILLDOWN' && inspectedBatch && <StatusDot status={inspectedBatch.status} />}
            subtitle={
              managementViewMode === 'GLOBAL'
                ? 'Every batch and region'
                : inspectedBatch
                  ? `${regionName(inspectedBatch.countryCode)} · ${plural(inspectedBatch.totalLeads, 'lead')}, ${inspectedBatch.unassignedLeads} waiting`
                  : undefined
            }
            actions={
              <Button
                title="Refresh the list"
                aria-label="Refresh the list"
                className="w-9 px-0"
                onClick={() => {
                  refetchLeads();
                  refetchBatchesMgmt();
                }}
              >
                <RefreshCw size={16} className={isLoadingLeads ? 'animate-spin' : ''} />
              </Button>
            }
          />

          <div className="space-y-4">
            <LeadCommandCenter
              country={inspectedBatch?.countryCode || country}
              batch={managementViewMode === 'DRILLDOWN' ? inspectedBatch : null}
              isAdminOrGm={isAdminOrGm}
              isDispatcher={isDispatcher}
              activeTab={activeTab}
              onSelectTab={handleTabChange}
            />
            <div className="overflow-clip rounded-xl border border-slate-200 bg-white">
              <Tabs
                items={getAllowedPipelineTabs(user?.role).map((id) => ({
                  id,
                  label: POOL_LABELS[id],
                  count: id === activeTab ? leadsResponse?.pagination?.total : undefined,
                }))}
                value={activeTab}
                onChange={handleTabChange}
              />
              {leadList}
            </div>
          </div>
        </>
      )}

      <TrialServiceModal
        lead={testServiceLead}
        isOpen={!!testServiceLead}
        onClose={() => setTestServiceLead(null)}
        onSubmit={(payload) => createTestServiceMutation.mutate(payload)}
        isPending={createTestServiceMutation.isPending}
      />

      {disqualifying && (
        <DisqualifyModal
          lead={disqualifying.lead}
          initialReason={disqualifying.reason}
          onClose={() => setDisqualifying(null)}
          onSubmit={(params) => disqualifyMutation.mutate(params)}
          isPending={disqualifyMutation.isPending}
        />
      )}

      {editingNote && (
        <DispatchNoteModal
          lead={editingNote.lead}
          initialText={editingNote.text}
          onClose={() => setEditingNote(null)}
          onSubmit={(params) => updateDispatcherNotesMutation.mutate(params)}
          isPending={updateDispatcherNotesMutation.isPending}
        />
      )}

      <ConvertFleetModal
        lead={convertingLead}
        isOpen={!!convertingLead}
        onClose={() => setConvertingLead(null)}
        onConvert={(params) => {
          convertMutation.mutate({
            id: params.id,
            customFleetCode: params.customFleetCode,
            extraData: {
              discountPercent: params.discountPercent,
              ...params.extraData,
            },
          });
        }}
        isPending={convertMutation.isPending}
      />

      {newFleetCredentials && <FleetLoginModal login={newFleetCredentials} onClose={() => setNewFleetCredentials(null)} />}

      <DispositionModal
        lead={selectedDispositionLead}
        isOpen={!!selectedDispositionLead}
        onClose={() => setSelectedDispositionLead(null)}
        onSubmit={(payload) => dispositionMutation.mutate(payload)}
        isPending={dispositionMutation.isPending}
      />

      <UploadSpreadsheetModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        defaultCountry={country}
        defaultBatchId={selectedBatchId || inspectedBatchId}
      />

      {batchToRevive && (
        <ReviveBatchModal
          isOpen={Boolean(batchToRevive)}
          batch={batchToRevive}
          onClose={() => setBatchToRevive(null)}
          onSuccess={() => {
            refetchBatchesMgmt();
            refetchBatches();
          }}
        />
      )}
    </div>
  );
}
