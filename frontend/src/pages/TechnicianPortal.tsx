import { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { jobService } from '../services/jobService';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';
import { useSocket } from '../context/SocketContext';
import { useUpdateJobStatus } from '../hooks/useJobs';

import TechnicianHeader from '../components/technician/TechnicianHeader';
import TechnicianTabs, { type TechnicianTabType } from '../components/technician/TechnicianTabs';
import TechnicianJobCard from '../components/technician/TechnicianJobCard';
import TechnicianDeclineModal from '../components/technician/TechnicianDeclineModal';
import TechnicianPaymentModal from '../components/technician/TechnicianPaymentModal';
import TechnicianLiveMapModal from '../components/technician/TechnicianLiveMapModal';
import { TechnicianJobDetailModal } from '../components/technician/TechnicianJobDetailModal';
import { useLiveJobTracker } from '../hooks/useLiveJobTracker';
import Button from '../components/ui/Button';

export default function TechnicianPortal() {
  const { user } = useAuth();
  const { currencySymbol } = useTenant();
  const { socket } = useSocket();
  const updateStatusMutation = useUpdateJobStatus();

  // Tab State: Defaults to PENDING so new incoming dispatches are seen first
  const [activeTab, setActiveTab] = useState<TechnicianTabType>('PENDING');

  // Modal States
  const [mapModalJob, setMapModalJob] = useState<any | null>(null);
  const [declineModalJob, setDeclineModalJob] = useState<any | null>(null);
  const [paymentModalJob, setPaymentModalJob] = useState<any | null>(null);
  const [detailModalJob, setDetailModalJob] = useState<any | null>(null);
  const [updatingJobId, setUpdatingJobId] = useState<string | null>(null);

  // Fetch driver assigned jobs
  const { data: jobsResponse, isFetching, isPending, isError, refetch } = useQuery({
    queryKey: ['technician-jobs', user?.id],
    queryFn: () => jobService.getJobs({ limit: 50, driverId: user?.id }),
    staleTime: 1000 * 30,
    refetchOnWindowFocus: true,
  });

  // Socket.io instant sync for driver jobs
  useEffect(() => {
    if (!socket) return;
    const handleJobUpdate = () => {
      refetch();
    };
    socket.on('job:assigned', handleJobUpdate);
    socket.on('job:status_updated', handleJobUpdate);
    socket.on('notification:job_assigned', handleJobUpdate);
    return () => {
      socket.off('job:assigned', handleJobUpdate);
      socket.off('job:status_updated', handleJobUpdate);
      socket.off('notification:job_assigned', handleJobUpdate);
    };
  }, [socket, refetch]);

  const rawJobs = jobsResponse?.data || [];
  // Strict driver isolation: include currently assigned jobs
  const driverJobs = useMemo(() => {
    if (!user?.id) return rawJobs;
    return rawJobs.filter((j: any) => {
      // Must be currently assigned to this driver
      const isAssignedToMe = (j.driverId === user.id || j.driver?.id === user.id);
      // If unassigned or declined by this driver, exclude from active/pending orders
      if (!isAssignedToMe || j.lastDeclinedDriverId === user.id) {
        return false;
      }
      return true;
    });
  }, [rawJobs, user]);

  // Split jobs into Pending and Active categories
  const { pendingJobs, activeJobs } = useMemo(() => {
    const pending: any[] = [];
    const active: any[] = [];

    driverJobs.forEach((job: any) => {
      // Completed and cancelled jobs belong in History (/history)
      if (job.status === 'COMPLETED' || job.status === 'CANCELLED') {
        return;
      }

      const disp = job.dispositionNotes;
      const st = job.status;
      const isAlreadyAccepted =
        disp === 'ACCEPTED' ||
        disp === 'EN_ROUTE' ||
        disp === 'ON_SCENE' ||
        disp === 'ARRIVED' ||
        st === 'ACCEPTED' ||
        st === 'EN_ROUTE' ||
        st === 'ON_SCENE' ||
        st === 'IN_PROGRESS';

      if (isAlreadyAccepted) {
        active.push(job);
      } else {
        pending.push(job);
      }
    });

    return {
      pendingJobs: pending,
      activeJobs: active,
    };
  }, [driverJobs]);

  // Continuous background GPS live tracker for active assignment
  const primaryActiveJob = activeJobs[0] || null;
  const currentTrackedJob = mapModalJob || primaryActiveJob;

  const {
    myLocation,
    distanceToJobMeters,
    gpsError,
    isTracking,
    requestImmediateLocation,
  } = useLiveJobTracker({
    activeJob: currentTrackedJob,
    autoStatusEnabled: true,
  });

  // Handler: Accept Job (moves job to ACTIVE)
  const handleAcceptJob = (jobId: string) => {
    setUpdatingJobId(jobId);

    updateStatusMutation.mutate(
      { id: jobId, status: 'ACCEPTED' },
      {
        onSuccess: () => {
          toast.success('Job accepted');
          setActiveTab('ACTIVE');
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.message || 'Could not accept the job. Try again.');
        },
        onSettled: () => {
          setUpdatingJobId(null);
        },
      }
    );
  };

  // Handler: Decline Job Confirmation (unassigns driver and resets status to PENDING on backend)
  const handleConfirmDecline = (reason: string) => {
    if (!declineModalJob) return;
    setUpdatingJobId(declineModalJob.id);
    updateStatusMutation.mutate(
      {
        id: declineModalJob.id,
        status: 'CANCELLED',
        driverDeclineReason: reason,
      },
      {
        onSuccess: () => {
          toast.success('Job declined and sent back to dispatch');
          setDeclineModalJob(null);
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.message || 'Could not decline the job. Try again.');
        },
        onSettled: () => {
          setUpdatingJobId(null);
        },
      }
    );
  };

  // Handler: Progress Job Stage (En Route / Arrived on Scene)
  const handleProgressStage = (jobId: string, nextStatus: string) => {
    setUpdatingJobId(jobId);
    updateStatusMutation.mutate(
      { id: jobId, status: nextStatus },
      {
        onSuccess: () => {
          const label = nextStatus === 'EN_ROUTE' ? 'On the way' : 'Arrived';
          toast.success(`Status changed: ${label}`);
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.message || 'Could not change the status. Try again.');
        },
        onSettled: () => {
          setUpdatingJobId(null);
        },
      }
    );
  };

  // Handler: Payment Complete (completes job, collects payment, informs driver)
  const handleCompletePayment = (data: {
    paymentMethod: 'CASH' | 'POS' | 'E_TRANSFER';
    amountCents: number;
    receiptFile: File | null;
  }) => {
    if (!paymentModalJob) return;

    // Image storage halted pending Cloudflare R2 integration; sending clean JSON payload
    setUpdatingJobId(paymentModalJob.id);
    updateStatusMutation.mutate(
      {
        id: paymentModalJob.id,
        payload: {
          status: 'COMPLETED',
          paymentMethod: data.paymentMethod,
          amountCents: data.amountCents,
          ...(data.paymentMethod === 'CASH' ? { cashAmountCents: data.amountCents } : {}),
        },
      },
      {
        onSuccess: () => {
          toast.success('Job completed. You can find it in History.');
          setPaymentModalJob(null);
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.message || 'Could not complete the job. Try again.');
        },
        onSettled: () => {
          setUpdatingJobId(null);
        },
      }
    );
  };

  const currentTabJobs = activeTab === 'PENDING' ? pendingJobs : activeJobs;

  return (
    <div className="mx-auto max-w-2xl">
      <TechnicianHeader isRefreshing={isFetching} onRefresh={() => refetch()} />

      <div className="overflow-clip rounded-xl border border-slate-200 bg-white">
        <TechnicianTabs
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          pendingCount={jobsResponse && pendingJobs.length}
          activeCount={jobsResponse && activeJobs.length}
        />

        {isPending ? (
          <p role="status" className="px-4 py-10 text-center text-sm text-slate-600">
            Loading your jobs…
          </p>
        ) : isError && !jobsResponse ? (
          <div role="alert" className="space-y-3 px-4 py-10 text-center text-sm text-slate-700">
            <p>Your jobs could not be loaded. Check your connection.</p>
            <Button size="lg" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : currentTabJobs.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm">
            <p className="font-semibold text-slate-900">
              {activeTab === 'PENDING' ? 'No new jobs' : 'No jobs in progress'}
            </p>
            <p className="mt-1 text-slate-600">
              {activeTab === 'PENDING'
                ? 'Jobs that dispatch sends you appear here.'
                : 'Accept a new job to start.'}
            </p>
          </div>
        ) : (
          <div className="divide-y-8 divide-slate-100">
            {currentTabJobs.map((job) => (
              <TechnicianJobCard
                key={job.id}
                job={job}
                tabType={activeTab}
                currencySymbol={currencySymbol}
                isUpdating={updatingJobId === job.id}
                onAccept={handleAcceptJob}
                onDecline={(j) => setDeclineModalJob(j)}
                onProgressStage={handleProgressStage}
                onOpenPayment={(j) => setPaymentModalJob(j)}
                onViewDetails={(j) => setDetailModalJob(j)}
                onOpenMap={(j) => setMapModalJob(j)}
              />
            ))}
          </div>
        )}
      </div>

      {mapModalJob && (
        <TechnicianLiveMapModal
          isOpen={true}
          onClose={() => setMapModalJob(null)}
          job={mapModalJob}
          currencySymbol={currencySymbol}
          onOpenPaymentModal={(j) => {
            setMapModalJob(null);
            setPaymentModalJob(j);
          }}
          onStatusUpdate={handleProgressStage}
          onAccept={(jobId) => {
            setMapModalJob(null);
            handleAcceptJob(jobId);
          }}
          onDecline={(j) => {
            setMapModalJob(null);
            setDeclineModalJob(j);
          }}
          myLocation={myLocation}
          distanceToJobMeters={distanceToJobMeters}
          displacementMeters={distanceToJobMeters}
          isTracking={isTracking}
          gpsError={gpsError}
          requestImmediateLocation={requestImmediateLocation}
        />
      )}

      {declineModalJob && (
        <TechnicianDeclineModal
          isOpen={true}
          onClose={() => setDeclineModalJob(null)}
          jobCode={declineModalJob.jobCode || declineModalJob.jobNumber}
          isSubmitting={updatingJobId === declineModalJob.id}
          onConfirmDecline={handleConfirmDecline}
        />
      )}

      {paymentModalJob && (
        <TechnicianPaymentModal
          isOpen={true}
          onClose={() => setPaymentModalJob(null)}
          job={paymentModalJob}
          currencySymbol={currencySymbol}
          isSubmitting={updatingJobId === paymentModalJob.id}
          onComplete={handleCompletePayment}
        />
      )}

      {detailModalJob && (
        <TechnicianJobDetailModal
          isOpen={true}
          job={detailModalJob}
          onClose={() => setDetailModalJob(null)}
          currencySymbol={currencySymbol}
          onOpenPaymentModal={(j) => {
            setDetailModalJob(null);
            setPaymentModalJob(j);
          }}
        />
      )}
    </div>
  );
}
