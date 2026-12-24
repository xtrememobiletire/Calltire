import { RefreshCw } from 'lucide-react';
import Button from '../ui/Button';
import PageHeader from '../ui/PageHeader';

interface TechnicianHeaderProps {
  isRefreshing: boolean;
  onRefresh: () => void;
}

export default function TechnicianHeader({ isRefreshing, onRefresh }: TechnicianHeaderProps) {
  return (
    <PageHeader
      title="My jobs"
      className="max-sm:flex-row max-sm:items-center"
      actions={
        <Button size="lg" onClick={onRefresh} disabled={isRefreshing}>
          <RefreshCw className={isRefreshing ? 'size-4 animate-spin' : 'size-4'} />
          Refresh
        </Button>
      }
    />
  );
}
