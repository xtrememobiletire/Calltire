import { useNavigate } from 'react-router-dom';
import Button from '../ui/Button';

/** Saved vehicles, each with a shortcut that opens the request form with it chosen. */
export default function MemberVehicleList({ vehicles }: { vehicles: any[] }) {
  const navigate = useNavigate();

  return (
    <ul className="divide-y divide-slate-100">
      {vehicles.map((v) => (
        <li
          key={v.id}
          className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 text-[13px] leading-5 text-slate-600 sm:px-5"
        >
          <div className="min-w-0 flex-1 basis-44">
            <p className="break-words text-[15px] font-semibold leading-5 text-slate-900">
              {v.year} {v.make} {v.model}
            </p>
            <p className="mt-0.5 break-words">
              {[v.licensePlate || 'No plate', v.tireSize === 'TBD' ? 'No tire size' : v.tireSize, v.color]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {v.vin && <p className="break-all text-xs leading-4.5 text-slate-500">VIN {v.vin}</p>}
          </div>
          <Button
            onClick={() => navigate('/member/request', { state: { selectedVehicleId: v.id } })}
            aria-label={`Request service for ${v.year} ${v.make} ${v.model}`}
            className="min-h-11 max-sm:w-full sm:min-h-9"
          >
            Request service
          </Button>
        </li>
      ))}
    </ul>
  );
}
