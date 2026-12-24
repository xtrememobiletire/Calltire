import { useEffect, useId, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { REGIONS } from '../../constants/regions';
import { api } from '../../utils/api';
import { cn } from '../../utils/cn';
import Button from '../ui/Button';
import Dialog from '../ui/Dialog';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Tabs from '../ui/Tabs';
import { plural, readable } from './leadDisplay';

const LABEL = 'mb-1 block text-[13px] font-medium text-slate-700';
const DESTINATIONS = [
  { id: 'EXISTING', label: 'Add to a batch' },
  { id: 'NEW', label: 'New batch' },
] as const;

interface UploadSpreadsheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCountry: string;
  defaultBatchId?: string | null;
}

export default function UploadSpreadsheetModal({
  isOpen,
  onClose,
  defaultCountry,
  defaultBatchId = null,
}: UploadSpreadsheetModalProps) {
  const id = useId();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [countryCode, setCountryCode] = useState(defaultCountry || 'CA');
  const [destinationMode, setDestinationMode] = useState<'EXISTING' | 'NEW'>('EXISTING');
  const [targetBatchId, setTargetBatchId] = useState<string>(defaultBatchId || '');
  const [batchName, setBatchName] = useState('');
  const [activationMode, setActivationMode] = useState<'IMMEDIATE' | 'SCHEDULED'>('IMMEDIATE');
  const [scheduledDate, setScheduledDate] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // Fetch existing batches so VA / Admin can select a specific campaign
  const { data: batches = [] } = useQuery({
    queryKey: ['batches-all-modal'],
    queryFn: async () => {
      const res = await api.get('/leads/batches');
      return res.data?.data || [];
    },
    enabled: isOpen,
  });

  useEffect(() => {
    if (defaultBatchId) {
      setTargetBatchId(defaultBatchId);
      setDestinationMode('EXISTING');
    } else if (batches.length > 0 && !targetBatchId) {
      setTargetBatchId(batches[0].id);
      setCountryCode(batches[0].countryCode || defaultCountry || 'CA');
    }
  }, [defaultBatchId, batches, defaultCountry, targetBatchId]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      validateAndSetFile(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (file: File) => {
    const validExtensions = ['.xlsx', '.xls', '.csv'];
    const hasValidExt = validExtensions.some((ext) => file.name.toLowerCase().endsWith(ext));
    if (!hasValidExt) {
      toast.error('This file type is not supported. Choose an Excel (.xlsx, .xls) or CSV file.');
      return;
    }
    setSelectedFile(file);
    if (!batchName) {
      const defaultName = file.name.replace(/\.[^/.]+$/, '');
      setBatchName(defaultName);
    }
  };

  const handleDownloadTemplate = () => {
    const headers = [
      'Company Name',
      'Contact Person',
      'Fleet Manager',
      'CEO / Owner',
      'Phone',
      'Alt Phone',
      'Email',
      'POA Email',
      'Address',
      'Number of Units',
    ];
    const sampleRow = [
      'Apex Logistics Inc',
      'Mark Davis',
      'Tom Miller',
      'Mark Davis',
      '+14165550188',
      '+14165550189',
      'dispatch@apexlogistics.com',
      'billing@apexlogistics.com',
      '100 Main St, Toronto, ON',
      '24',
    ];
    const csvContent = [headers.join(','), sampleRow.join(',')].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'call_mobile_tire_leads_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Template downloaded');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error('Choose a spreadsheet first');
      return;
    }

    if (destinationMode === 'EXISTING' && !targetBatchId) {
      toast.error('Choose a batch for these leads');
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      if (destinationMode === 'EXISTING' && targetBatchId) {
        formData.append('batchId', targetBatchId);
        formData.append('countryCode', countryCode);
      } else {
        formData.append('countryCode', countryCode);
        formData.append('activationMode', activationMode);
        if (activationMode === 'SCHEDULED' && scheduledDate) {
          formData.append('scheduledDate', new Date(scheduledDate).toISOString());
        }
        if (batchName.trim()) {
          formData.append('batchName', batchName.trim());
        }
      }

      const res = await api.post('/leads/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const importedCount = res.data?.data?.importedCount || 0;
      toast.success(`${plural(importedCount, 'lead')} uploaded`);

      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['lead-stats'] });
      queryClient.invalidateQueries({ queryKey: ['agent-queue'] });
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['batches-all-modal'] });
      queryClient.invalidateQueries({ queryKey: ['available-batches-va'] });
      queryClient.invalidateQueries({ queryKey: ['management-batches'] });

      setSelectedFile(null);
      setBatchName('');
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || 'Could not upload the spreadsheet. Try again.');
    } finally {
      setIsUploading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog title="Upload leads" description="From an Excel or CSV file" onClose={onClose} closeOnBackdrop>
      <form onSubmit={handleSubmit}>
        <Tabs items={DESTINATIONS} value={destinationMode} onChange={setDestinationMode} />

        <div className="space-y-4 px-4 py-4 sm:px-5">
          {destinationMode === 'EXISTING' ? (
            batches.length === 0 ? (
              <p className="text-[13px] leading-5 text-slate-600">There are no batches yet. Choose &quot;New batch&quot; to make one.</p>
            ) : (
              <div>
                <label htmlFor={`${id}-batch`} className={LABEL}>
                  Batch
                </label>
                <Select
                  id={`${id}-batch`}
                  value={targetBatchId}
                  onChange={(e) => {
                    const batchId = e.target.value;
                    setTargetBatchId(batchId);
                    const b = batches.find((x: any) => x.id === batchId);
                    if (b) setCountryCode(b.countryCode);
                  }}
                >
                  <option value="">Choose a batch</option>
                  {batches.map((b: any) => (
                    <option key={b.id} value={b.id}>
                      {b.batchName} ({b.countryCode}, {readable(b.status).toLowerCase()}, {plural(b.totalLeads, 'lead')})
                    </option>
                  ))}
                </Select>
              </div>
            )
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${id}-name`} className={LABEL}>
                    Batch name
                  </label>
                  <Input
                    id={`${id}-name`}
                    value={batchName}
                    onChange={(e) => setBatchName(e.target.value)}
                    placeholder="For example Ontario logistics"
                  />
                </div>
                <div>
                  <label htmlFor={`${id}-region`} className={LABEL}>
                    Region
                  </label>
                  <Select id={`${id}-region`} value={countryCode} onChange={(e) => setCountryCode(e.target.value)}>
                    {Object.values(REGIONS).map(({ code, name }) => (
                      <option key={code} value={code}>
                        {name}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <fieldset>
                <legend className={LABEL}>Start calling</legend>
                <div className="flex flex-wrap gap-x-6">
                  {(
                    [
                      ['IMMEDIATE', 'Now'],
                      ['SCHEDULED', 'On a date'],
                    ] as const
                  ).map(([value, label]) => (
                    <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2 text-[13px] text-slate-900 sm:min-h-8">
                      <input
                        type="radio"
                        name={`${id}-start`}
                        checked={activationMode === value}
                        onChange={() => setActivationMode(value)}
                        className="size-4"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>

              {activationMode === 'SCHEDULED' && (
                <div>
                  <label htmlFor={`${id}-date`} className={LABEL}>
                    Start date and time
                  </label>
                  <Input
                    id={`${id}-date`}
                    type="datetime-local"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                  />
                </div>
              )}
            </>
          )}

          <div>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-slate-700">File</span>
              <Button variant="ghost" size="sm" onClick={handleDownloadTemplate} className="max-sm:min-h-11">
                <Download className="size-3.5" />
                <span>Download template</span>
              </Button>
            </div>
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                'cursor-pointer rounded-lg border border-dashed px-4 py-6 text-center text-[13px] leading-5 transition-colors',
                dragActive ? 'border-slate-900 bg-slate-50' : 'border-slate-300 hover:border-slate-400 hover:bg-slate-50'
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                aria-label="Spreadsheet file"
                onChange={handleFileChange}
                className="hidden"
              />
              {selectedFile ? (
                <>
                  <p className="break-words font-medium text-slate-900">{selectedFile.name}</p>
                  <p className="text-xs tabular-nums text-slate-500">{(selectedFile.size / 1024).toFixed(1)} KB</p>
                  <Button
                    size="sm"
                    className="mt-3 max-sm:min-h-11"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedFile(null);
                    }}
                  >
                    Remove file
                  </Button>
                </>
              ) : (
                <>
                  {/* The click reaches the box. The button is here so the keyboard can choose a file too. */}
                  <button
                    type="button"
                    className="cursor-pointer rounded-sm font-medium text-slate-900 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                  >
                    Choose a file
                  </button>{' '}
                  or drop it here
                  <p className="text-xs text-slate-500">.xlsx, .xls or .csv</p>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
          <Button onClick={onClose} disabled={isUploading} className="max-sm:min-h-11">
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!selectedFile || isUploading} className="max-sm:min-h-11">
            {isUploading ? 'Uploading...' : 'Upload leads'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
