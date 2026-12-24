import { Search } from 'lucide-react';
import Input from '../ui/Input';

interface SearchFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

/** Search row on the top edge of a list surface. */
export default function SearchField({ label, placeholder, value, onChange }: SearchFieldProps) {
  return (
    <div className="border-b border-slate-200 px-4 py-3 sm:px-5">
      <div className="relative sm:max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
        <Input
          type="search"
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="pl-9"
        />
      </div>
    </div>
  );
}
