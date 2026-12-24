import { useQuery } from '@tanstack/react-query';
import { jobService } from '../services/jobService';
import { useTenant } from '../context/TenantContext';

export function useDashboardStats(timeframe: string) {
  const { country } = useTenant();
  return useQuery({
    queryKey: ['dashboard-stats', country, timeframe],
    queryFn: () => jobService.getDashboardStats(country, timeframe),
    refetchInterval: 30000,
    // Keeps the charts up while another period loads, but never one region's money under another's currency.
    placeholderData: (previous, query) => (query?.queryKey[1] === country ? previous : undefined),
  });
}
