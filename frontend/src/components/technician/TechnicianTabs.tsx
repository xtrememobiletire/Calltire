import Tabs from '../ui/Tabs';

export type TechnicianTabType = 'PENDING' | 'ACTIVE';

interface TechnicianTabsProps {
  activeTab: TechnicianTabType;
  onChangeTab: (tab: TechnicianTabType) => void;
  /** Leave the counts out while the jobs are not loaded. */
  pendingCount?: number;
  activeCount?: number;
}

export default function TechnicianTabs({ activeTab, onChangeTab, pendingCount, activeCount }: TechnicianTabsProps) {
  return (
    <Tabs
      items={[
        { id: 'PENDING', label: 'New', count: pendingCount },
        { id: 'ACTIVE', label: 'In progress', count: activeCount },
      ]}
      value={activeTab}
      onChange={onChangeTab}
    />
  );
}
