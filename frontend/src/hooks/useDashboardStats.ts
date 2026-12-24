import { useQuery } from '@tanstack/react-query';
import { jobService } from '../services/jobService';
import { useTenant } from '../context/TenantContext';

export function useDashboardStats(timeframe: string) {
  const { country } = useTenant();
  return useQuery({
    queryKey: ['dashboard-stats', country, timeframe],
    queryFn: () => jobService.getDashboardStats(country, timeframe),
    refetchInterval: 30000,
  });
}
