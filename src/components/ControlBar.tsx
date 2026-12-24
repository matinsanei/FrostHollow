import {
  Flame,
  Moon,
  Shuffle,
  Snowflake,
  Sun,
  Sunset,
  Wind,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { SceneActivity, SceneMode, WeatherPreset, ZoomLevel } from '../diorama/types';

interface ControlBarProps {
  mode: SceneMode;
  activeScene: SceneActivity;
  zoom: ZoomLevel;
  weather: WeatherPreset;
  onSelectMode: (mode: SceneMode) => void;
  onToggleZoom: () => void;
  onSelectWeather: (weather: WeatherPreset) => void;
}

const SCENE_BUTTONS: Array<{
  id: SceneMode;
  label: string;
  shortLabel: string;
  ariaLabel: string;
}> = [
  { id: 'auto', label: 'Auto-Cycle', shortLabel: 'Auto', ariaLabel: 'Auto-Cycle all scenes' },
  { id: 'skating', label: 'Ice Skating', shortLabel: 'Skate', ariaLabel: 'Ice Skating scene' },
  { id: 'swing', label: 'Swing', shortLabel: 'Swing', ariaLabel: 'Cozy Swing scene' },
  { id: 'kite', label: 'Kite Flying', shortLabel: 'Kite', ariaLabel: 'Kite Flying scene' },
  { id: 'camping', label: 'Camping', shortLabel: 'Camp', ariaLabel: 'Camping and campfire scene' },
];

const WEATHER_BUTTONS: Array<{
  id: WeatherPreset;
  label: string;
  ariaLabel: string;
}> = [
  { id: 'day', label: 'Day', ariaLabel: 'Snowy Day lighting' },
  { id: 'sunset', label: 'Sunset', ariaLabel: 'Golden Sunset lighting' },
  { id: 'night', label: 'Night', ariaLabel: 'Cozy Night lighting' },
];

function SceneIcon({ id }: { id: SceneMode }) {
  switch (id) {
    case 'auto':
      return <Shuffle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'skating':
      return <Snowflake className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'swing':
      return (
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-3.5 w-3.5 shrink-0"
          aria-hidden="true"
        >
          <path d="M2 3h12M5 3v7.5M11 3v7.5M3.5 10.5h9" />
        </svg>
      );
    case 'kite':
      return <Wind className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'camping':
      return <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
}

function WeatherIcon({ id }: { id: WeatherPreset }) {
  switch (id) {
    case 'day':
      return <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'sunset':
      return <Sunset className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'night':
      return <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
}

export function ControlBar({
  mode,
  activeScene,
  zoom,
  weather,
  onSelectMode,
  onToggleZoom,
  onSelectWeather,
}: ControlBarProps) {
  const isDark = weather === 'night';
  const isSunset = weather === 'sunset';

  const shellTone = isDark
    ? 'bg-[#121c33]/92 border-[#31456e]/80 text-slate-100 shadow-[0_12px_32px_rgba(4,9,24,0.55)]'
    : isSunset
    ? 'bg-[#2c1f2b]/90 border-[#6e4b52]/70 text-amber-50 shadow-[0_12px_30px_rgba(38,16,24,0.38)]'
    : 'bg-[#f8fbff]/92 border-[#cbdceb]/90 text-slate-800 shadow-[0_10px_28px_rgba(24,52,84,0.16)]';

  const dividerTone = isDark
    ? 'bg-slate-600/50'
    : isSunset
    ? 'bg-amber-200/25'
    : 'bg-slate-300/80';

  const inactiveBtn = isDark
    ? 'text-slate-300 hover:text-white hover:bg-white/10'
    : isSunset
    ? 'text-amber-100/85 hover:text-white hover:bg-white/10'
    : 'text-slate-600 hover:text-slate-950 hover:bg-slate-200/70';

  const activeBtn = isDark
    ? 'bg-amber-400/95 text-slate-950 shadow-sm'
    : isSunset
    ? 'bg-amber-300 text-slate-950 shadow-sm'
    : 'bg-slate-900 text-white shadow-sm';

  const autoSubHighlight = isDark
    ? 'text-amber-300'
    : isSunset
    ? 'text-amber-200'
    : 'text-sky-700';

  return (
    <nav
      aria-label="Diorama controls"
      className="pointer-events-none fixed inset-x-0 bottom-3 sm:bottom-5 z-20 flex justify-center px-2.5"
    >
      <div
        className={`pointer-events-auto transition-theme flex max-w-full flex-wrap items-center justify-center gap-1 sm:gap-1.5 rounded-3xl sm:rounded-full border px-2 py-1.5 sm:px-2.5 sm:py-1.5 transition-colors duration-300 ${shellTone}`}
      >
        {/* Scene Selector Group */}
        <div role="group" aria-label="Activity scenes" className="flex items-center gap-0.5 sm:gap-1">
          {SCENE_BUTTONS.map((btn) => {
            const isSelected = mode === btn.id;
            const isAutoActiveSub = mode === 'auto' && btn.id === activeScene;
            return (
              <button
                key={btn.id}
                type="button"
                aria-label={btn.ariaLabel}
                aria-pressed={isSelected}
                onClick={() => onSelectMode(btn.id)}
                className={`inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-full px-2.5 sm:px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 cursor-pointer ${
                  isSelected
                    ? activeBtn
                    : isAutoActiveSub
                    ? `${inactiveBtn} ${autoSubHighlight} font-semibold`
                    : inactiveBtn
                }`}
              >
                <SceneIcon id={btn.id} />
                <span className="hidden md:inline">{btn.label}</span>
                <span className="md:hidden">{btn.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <span className={`hidden sm:block h-5 w-px shrink-0 ${dividerTone}`} aria-hidden="true" />

        {/* Camera Zoom Toggle + Weather / Time of Day */}
        <div className="flex items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            aria-label={zoom === 1 ? 'Switch to 2x follow camera zoom' : 'Switch to 1x wide diorama view'}
            aria-pressed={zoom === 2}
            onClick={onToggleZoom}
            className={`inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-full px-2.5 sm:px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 cursor-pointer ${
              zoom === 2 ? activeBtn : inactiveBtn
            }`}
          >
            {zoom === 2 ? (
              <ZoomOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ZoomIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="tabular-nums">{zoom === 2 ? '2x Follow' : '1x Wide'}</span>
          </button>

          <span className={`h-4 sm:h-5 w-px shrink-0 mx-0.5 ${dividerTone}`} aria-hidden="true" />

          <div role="group" aria-label="Time of day and weather" className="flex items-center gap-0.5">
            {WEATHER_BUTTONS.map((w) => {
              const isSelected = weather === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  aria-label={w.ariaLabel}
                  aria-pressed={isSelected}
                  onClick={() => onSelectWeather(w.id)}
                  className={`inline-flex h-8 sm:h-9 items-center gap-1 rounded-full px-2 sm:px-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 cursor-pointer ${
                    isSelected ? activeBtn : inactiveBtn
                  }`}
                >
                  <WeatherIcon id={w.id} />
                  <span className="hidden sm:inline">{w.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
