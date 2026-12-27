import { Settings, Wifi, Sparkles, History } from 'lucide-react';
import { HealthStatus } from '../types/pustak';
import { PustakPranaLogo } from './PustakPranaLogo';

interface TopBarProps {
  health: HealthStatus;
  onOpenSettings: () => void;
  onOpenLibrary?: () => void;
  savedCount?: number;
  onGoHome?: () => void;
  compact?: boolean;
}

export function TopBar({
  health,
  onOpenSettings,
  onOpenLibrary,
  savedCount = 0,
  onGoHome,
  compact = false,
}: TopBarProps) {
  return (
    <header className={`flex items-center justify-between gap-2 px-4 pt-safe ${compact ? 'py-2' : 'py-3'}`}>
      <button
        type="button"
        onClick={onGoHome}
        className="flex items-center gap-2.5 text-left group focus:outline-none"
      >
        <PustakPranaLogo size="sm" className="transition group-active:scale-95" />
        <div className="leading-tight">
          <div className="text-[15px] font-extrabold tracking-tight text-white">PustakPrana</div>
          <div className="text-[11px] font-medium text-amber-200/85">Patram 1.5 • Living Tutor</div>
        </div>
      </button>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onOpenSettings}
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur-md transition active:scale-95 border whitespace-nowrap ${
            health.online
              ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
              : 'bg-amber-500/20 text-amber-200 border-amber-400/40'
          }`}
        >
          {health.online ? (
            <>
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              <Wifi className="h-3 w-3 shrink-0" />
              <span className="sm:hidden">Live GPU</span>
              <span className="hidden sm:inline">Live Patram GPU</span>
            </>
          ) : (
            <>
              <Sparkles className="h-3 w-3 shrink-0 text-amber-300" />
              <span>Demo Mode</span>
            </>
          )}
        </button>

        {onOpenLibrary && (
          <button
            type="button"
            onClick={onOpenLibrary}
            aria-label={`Saved Scans (${savedCount})`}
            title={`Saved Scans (${savedCount})`}
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-slate-900/70 text-white backdrop-blur-md transition hover:bg-slate-800/85 active:scale-95"
          >
            <History className="h-4 w-4 text-amber-200" />
            {savedCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-extrabold text-slate-950 shadow">
                {savedCount}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open Settings"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-slate-900/70 text-white backdrop-blur-md transition hover:bg-slate-800/85 active:scale-95"
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
