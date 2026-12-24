import { toast } from 'sonner';
import Button from '../ui/Button';
import Dialog from '../ui/Dialog';

export interface FleetLogin {
  email: string;
  tempPassword?: string;
  fleetCode?: string;
  companyName?: string;
}

/** Portal login of a fleet that was just created. The password is shown this once. */
export default function FleetLoginModal({ login, onClose }: { login: FleetLogin; onClose: () => void }) {
  const portalUrl = `${window.location.origin}/login`;
  const password = login.tempPassword || '(Custom password set)';

  const copyAll = () => {
    const txt = `🏢 CALL TIRE Inc. — Fleet Manager Portal
🔗 Portal: ${portalUrl}
🏷️ Fleet Code: ${login.fleetCode}
📧 Email: ${login.email}
🔑 Password: ${password}`;
    navigator.clipboard.writeText(txt);
    toast.success('Login details copied');
  };

  return (
    <Dialog title="Fleet account created" description={login.companyName} onClose={onClose} closeOnBackdrop className="max-w-md">
      <div className="px-4 py-4 sm:px-5">
        <p className="text-[13px] leading-5 text-slate-600">
          Send this login to the fleet manager. Copy it now: the password is shown only once.
        </p>
        <dl className="mt-3 grid grid-cols-[6rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-[13px] leading-5">
          {[
            ['Portal', portalUrl],
            ['Fleet code', login.fleetCode || '—'],
            ['Email', login.email],
            ['Password', password],
          ].map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-slate-500">{label}</dt>
              <dd className="select-all break-words font-medium text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="flex justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
        <Button onClick={onClose} className="max-sm:min-h-11">
          Close
        </Button>
        <Button variant="primary" className="max-sm:min-h-11" onClick={copyAll}>
          Copy login details
        </Button>
      </div>
    </Dialog>
  );
}
