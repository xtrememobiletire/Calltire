import { Phone } from 'lucide-react';
import { cleanText } from '../../utils/displayFormatters';
import Button from '../ui/Button';
import Panel from '../ui/Panel';

interface CallbacksDueProps {
  callbacks: any[];
  onCall: (lead: any) => void;
  onLogOutcome: (lead: any) => void;
}

/** Callbacks the caller promised, under the lead they are working on. */
export default function CallbacksDue({ callbacks, onCall, onLogOutcome }: CallbacksDueProps) {
  return (
    <Panel title="Callbacks due" count={callbacks.length}>
      <ul className="divide-y divide-slate-100">
        {callbacks.map((cb) => (
          <li key={cb.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 text-[13px] leading-5 sm:px-5">
            <div className="min-w-0">
              <p className="break-words font-medium text-slate-900">{cleanText(cb.companyName)}</p>
              <p className="text-xs leading-4.5 tabular-nums text-slate-500">
                {[cb.contactPerson, cb.phone, cb.callbackTime && `Call at ${cb.callbackTime}`].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="flex gap-2">
              <Button className="max-sm:min-h-11" onClick={() => onCall(cb)}>
                <Phone size={16} />
                <span>Call</span>
              </Button>
              <Button className="max-sm:min-h-11" onClick={() => onLogOutcome(cb)}>
                Log outcome
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
