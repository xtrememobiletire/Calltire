import { useState, useEffect } from 'react';
import FleetInfoSection, { type FleetFormData } from '../fleets/FleetInfoSection';
import FleetVehiclesSection, { type FleetVehicleItem } from '../fleets/FleetVehiclesSection';
import FleetDriversSection, { type FleetDriverItem } from '../fleets/FleetDriversSection';
import { cleanText } from '../../utils/displayFormatters';
import Button from '../ui/Button';
import Dialog from '../ui/Dialog';
import Tabs from '../ui/Tabs';
import { plural } from './leadDisplay';

interface ConvertFleetModalProps {
  lead: any | null;
  isOpen: boolean;
  onClose: () => void;
  onConvert: (params: {
    id: string;
    customFleetCode?: string;
    discountPercent?: number;
    extraData?: any;
  }) => void;
  isPending: boolean;
}

type TabType = 'details' | 'vehicles' | 'drivers';

export default function ConvertFleetModal({
  lead,
  isOpen,
  onClose,
  onConvert,
  isPending,
}: ConvertFleetModalProps) {
  const [activeTab, setActiveTab] = useState<TabType>('details');

  const [formData, setFormData] = useState<FleetFormData>({
    companyName: '',
    contactPerson: '',
    fleetManager: '',
    ceoOwnerName: '',
    phone: '',
    altPhone: '',
    email: '',
    password: '',
    paymentTerms: 'NET_30',
    creditLimit: '',
    poaEmail: '',
    address: '',
    website: '',
    numberOfUnits: '',
    customFleetCode: '',
    discountPercent: 0,
  });

  const [vehicles, setVehicles] = useState<FleetVehicleItem[]>([]);
  const [drivers, setDrivers] = useState<FleetDriverItem[]>([]);

  useEffect(() => {
    if (lead) {
      setFormData({
        companyName: lead.companyName || '',
        contactPerson: lead.contactPerson || '',
        fleetManager: lead.fleetManager || '',
        ceoOwnerName: lead.ceoOwnerName || '',
        phone: lead.phone || '',
        altPhone: lead.altPhone || '',
        email: lead.email || '',
        password: '',
        paymentTerms: 'NET_30',
        creditLimit: '',
        poaEmail: lead.poaEmail || '',
        address: lead.address || '',
        website: lead.website || '',
        numberOfUnits: lead.numberOfUnits || '',
        customFleetCode: `XMT-${Math.floor(1000 + Math.random() * 9000)}`,
        discountPercent: 0,
      });
      setVehicles([]);
      setDrivers([]);
      setActiveTab('details');
    }
  }, [lead]);

  if (!isOpen || !lead) return null;

  const handleFieldChange = (field: keyof FleetFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddVehicle = (vehicle: FleetVehicleItem) => {
    setVehicles((prev) => [...prev, vehicle]);
  };

  const handleRemoveVehicle = (index: number) => {
    setVehicles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddDriver = (driver: FleetDriverItem) => {
    setDrivers((prev) => [...prev, driver]);
  };

  const handleRemoveDriver = (index: number) => {
    setDrivers((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConvert({
      id: lead.id,
      customFleetCode: formData.customFleetCode || undefined,
      discountPercent: formData.discountPercent,
      extraData: {
        companyName: formData.companyName,
        contactPerson: formData.contactPerson,
        fleetManager: formData.fleetManager,
        ceoOwnerName: formData.ceoOwnerName,
        phone: formData.phone,
        altPhone: formData.altPhone,
        email: formData.email,
        password: formData.password || undefined,
        paymentTerms: formData.paymentTerms || 'NET_30',
        creditLimit: formData.creditLimit || undefined,
        poaEmail: formData.poaEmail,
        address: formData.address,
        website: formData.website,
        numberOfUnits: formData.numberOfUnits,
        vehicles,
        drivers,
      },
    });
  };

  return (
    <Dialog
      title="Convert to fleet"
      description={cleanText(formData.companyName || lead.companyName)}
      onClose={onClose}
      closeOnBackdrop
      className="flex max-h-[calc(100dvh-1.5rem)] max-w-3xl flex-col overflow-hidden sm:max-h-[92dvh]"
    >
      <Tabs
        className="shrink-0"
        items={[
          { id: 'details', label: 'Company and terms' },
          { id: 'vehicles', label: 'Vehicles', count: vehicles.length },
          { id: 'drivers', label: 'Drivers', count: drivers.length },
        ]}
        value={activeTab}
        onChange={setActiveTab}
      />

      <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
        {activeTab === 'details' && (
          <FleetInfoSection formData={formData} onChange={handleFieldChange} countryCode={lead.countryCode} />
        )}

        {activeTab === 'vehicles' && (
          <FleetVehiclesSection vehicles={vehicles} onAddVehicle={handleAddVehicle} onRemoveVehicle={handleRemoveVehicle} />
        )}

        {activeTab === 'drivers' && (
          <FleetDriversSection
            drivers={drivers}
            onAddDriver={handleAddDriver}
            onRemoveDriver={handleRemoveDriver}
            countryCode={lead.countryCode}
          />
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 sm:px-5">
        <p className="text-xs text-slate-500">
          <span className="font-medium text-slate-900">{formData.customFleetCode || 'No fleet code'}</span>
          {lead.numberOfUnits ? ` · Lead lists ${plural(lead.numberOfUnits, 'unit')}` : ' · Units not recorded'}
        </p>
        <div className="ml-auto flex gap-2">
          <Button onClick={onClose} className="max-sm:min-h-11">
            Cancel
          </Button>
          <Button
            variant="primary"
            className="max-sm:min-h-11"
            disabled={isPending || !formData.companyName.trim() || !formData.phone.trim()}
            onClick={handleSubmit}
          >
            {isPending ? 'Converting...' : 'Convert to fleet'}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
