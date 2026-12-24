import type { Ref } from 'react';
import { Maximize2, Moon, Sun } from 'lucide-react';
import { cn } from '../../utils/cn';
import Button from '../ui/Button';

interface MapFrameProps {
  containerRef: Ref<HTMLDivElement>;
  error?: string | null;
  isDark: boolean;
  onToggleDark: () => void;
  onShowAll: () => void;
  className?: string;
  height: string;
}

/** Map canvas with its own controls. The surface around it draws the border. */
export default function MapFrame({ containerRef, error, isDark, onToggleDark, onShowAll, className, height }: MapFrameProps) {
  if (error) {
    return (
      <div className={cn('flex items-center justify-center bg-slate-50 p-8 text-center', className)} style={{ height }}>
        <p className="max-w-sm text-sm text-slate-600">{error}</p>
      </div>
    );
  }

  const themeLabel = isDark ? 'Use the light map' : 'Use the dark map';
  return (
    <div className={cn('relative overflow-hidden', className)}>
      <div className="absolute left-3 top-3 z-10 flex items-center gap-2">
        <Button size="sm" onClick={onShowAll}>
          <Maximize2 className="size-3.5" />
          Show all
        </Button>
        <Button size="icon" onClick={onToggleDark} title={themeLabel} aria-label={themeLabel}>
          {isDark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
        </Button>
      </div>
      <div ref={containerRef} style={{ width: '100%', height }} />
    </div>
  );
}
