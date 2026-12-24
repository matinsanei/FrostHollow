import { useCallback, useEffect, useRef, useState } from 'react';
import { ControlBar } from './components/ControlBar';
import { DioramaRenderer } from './diorama/renderer';
import {
  createSimulationState,
  setSceneMode,
  setWeatherPreset,
  setZoomLevel,
  stepSimulation,
  triggerAmbientGust,
  WORLD_H,
  WORLD_W,
} from './diorama/simulation';
import type {
  SceneActivity,
  SceneMode,
  SimulationState,
  WeatherPreset,
  ZoomLevel,
} from './diorama/types';

const SCENE_SUBTITLES: Record<SceneActivity, string> = {
  skating: 'Frozen Lake',
  swing: 'Meadow Swing',
  kite: 'Windy Clearing',
  camping: 'Pine Campfire',
};

export default function App() {
  const groundCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const entityCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<SimulationState | null>(null);
  const rendererRef = useRef<DioramaRenderer | null>(null);

  const [mode, setMode] = useState<SceneMode>('auto');
  const [activeScene, setActiveScene] = useState<SceneActivity>('skating');
  const [zoom, setZoom] = useState<ZoomLevel>(1);
  const [weather, setWeather] = useState<WeatherPreset>('day');

  // Keep body data attributes synced for clean external observability
  useEffect(() => {
    document.body.dataset.mode = mode;
    document.body.dataset.scene = activeScene;
    document.body.dataset.zoom = String(zoom);
    document.body.dataset.weather = weather;
  }, [mode, activeScene, zoom, weather]);

  // Mount dual-canvas sprite-stacking engine once (fully decoupled from React re-renders)
  useEffect(() => {
    const groundCanvas = groundCanvasRef.current;
    const entityCanvas = entityCanvasRef.current;
    if (!groundCanvas || !entityCanvas) return;

    const sim = createSimulationState('skating', 'day');
    const renderer = new DioramaRenderer(groundCanvas, entityCanvas);
    simRef.current = sim;
    rendererRef.current = renderer;

    // Pre-warm 0.8s so the initial frame already shows graceful skate trails & drifting snow
    for (let i = 0; i < 16; i++) {
      stepSimulation(sim, 0.05);
      renderer.render(sim, 0.05);
    }

    let rafId = 0;
    let lastTs = performance.now();
    let lastRenderTs = lastTs;
    let lastReportedScene: SceneActivity = sim.activeScene;

    const loop = (now: number) => {
      rafId = window.requestAnimationFrame(loop);
      if (now - lastRenderTs < 32) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      lastRenderTs = now;

      stepSimulation(sim, dt);
      renderer.render(sim, dt);

      if (sim.activeScene !== lastReportedScene) {
        lastReportedScene = sim.activeScene;
        setActiveScene(sim.activeScene);
      }
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      simRef.current = null;
      rendererRef.current = null;
    };
  }, []);

  const handleSelectMode = useCallback((nextMode: SceneMode) => {
    setMode(nextMode);
    if (simRef.current) {
      setSceneMode(simRef.current, nextMode);
      setActiveScene(simRef.current.activeScene);
    }
  }, []);

  const handleToggleZoom = useCallback(() => {
    setZoom((prev) => {
      const next: ZoomLevel = prev === 1 ? 2 : 1;
      if (simRef.current) {
        setZoomLevel(simRef.current, next);
      }
      return next;
    });
  }, []);

  const handleSelectWeather = useCallback((nextWeather: WeatherPreset) => {
    setWeather(nextWeather);
    if (simRef.current) {
      setWeatherPreset(simRef.current, nextWeather);
    }
  }, []);

  // Subtle interactive ambient snow sparkle puff when clicking on the diorama
  const handleStageClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const canvas = entityCanvasRef.current;
    const sim = simRef.current;
    if (!canvas || !sim) return;

    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const normX = (e.clientX - rect.left) / rect.width;
    const normY = (e.clientY - rect.top) / rect.height;
    const screenWorldX = normX * WORLD_W;
    const screenWorldY = normY * WORLD_H;

    // Invert active camera transform so clicks land accurately at both 1x and 2x zoom
    const { x: camX, y: camY, zoom: camZoom } = sim.camera;
    const worldX = (screenWorldX - WORLD_W / 2) / camZoom + camX;
    const worldY = (screenWorldY - WORLD_H / 2) / camZoom + camY;

    triggerAmbientGust(sim, worldX, worldY);
  }, []);

  // Optional crisp keyboard shortcuts (1-5 scenes, Z zoom, T weather)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '1') handleSelectMode('auto');
      else if (e.key === '2') handleSelectMode('skating');
      else if (e.key === '3') handleSelectMode('swing');
      else if (e.key === '4') handleSelectMode('kite');
      else if (e.key === '5') handleSelectMode('camping');
      else if (e.key.toLowerCase() === 'z') handleToggleZoom();
      else if (e.key.toLowerCase() === 't') {
        const order: WeatherPreset[] = ['day', 'sunset', 'night'];
        const current = simRef.current?.weather ?? 'day';
        const next = order[(order.indexOf(current) + 1) % order.length];
        handleSelectWeather(next);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectMode, handleSelectWeather, handleToggleZoom]);

  const outerBackdrop =
    weather === 'night'
      ? 'bg-[#091124]'
      : weather === 'sunset'
      ? 'bg-[#2a1d28]'
      : 'bg-[#dbe8f4]';

  const frameBorderStyle =
    weather === 'night'
      ? 'border-[#3b5587]/80 shadow-xl'
      : weather === 'sunset'
      ? 'border-[#f5c2a0]/55 shadow-xl'
      : 'border-white/90 shadow-lg';

  const innerFrostRing =
    weather === 'night'
      ? 'ring-1 ring-inset ring-sky-200/20'
      : weather === 'sunset'
      ? 'ring-1 ring-inset ring-amber-100/35'
      : 'ring-2 ring-inset ring-white/65';

  const titleTextTone =
    weather === 'night'
      ? 'text-slate-100'
      : weather === 'sunset'
      ? 'text-[#3d1e2b]'
      : 'text-slate-800';

  const subtitleTextTone =
    weather === 'night'
      ? 'text-slate-300/90'
      : weather === 'sunset'
      ? 'text-[#5e3442]'
      : 'text-slate-600';

  return (
    <main
      className={`transition-theme relative flex h-dvh w-screen items-center justify-center overflow-hidden p-2.5 sm:p-5 lg:p-6 transition-colors duration-200 ${outerBackdrop}`}
    >
      {/* Large Rounded Pill-Shaped Frosted Diorama Viewport */}
      <div
        data-testid="diorama-stage"
        onClick={handleStageClick}
        className={`relative h-full w-full sm:h-auto sm:w-full sm:max-w-[min(100%,calc((100dvh-3rem)*16/9))] sm:aspect-[16/9] overflow-hidden rounded-[28px] sm:rounded-[44px] lg:rounded-[56px] border-2 select-none cursor-pointer transition-colors duration-200 ${frameBorderStyle}`}
      >
        {/* Bottom Layer: Persistent Ground & Slowly Fading Skate/Footstep Trails */}
        <canvas
          ref={groundCanvasRef}
          data-testid="ground-canvas"
          aria-hidden="true"
          className="pixel-canvas absolute inset-0 h-full w-full object-cover"
        />

        {/* Top Layer: Dynamic Y-Sorted Sprite-Stacked Entities, Weather & Lighting */}
        <canvas
          ref={entityCanvasRef}
          data-testid="entity-canvas"
          role="img"
          aria-label={`Frosthollow winter pixel-art diorama currently showing ${SCENE_SUBTITLES[activeScene]}`}
          className="pixel-canvas absolute inset-0 h-full w-full object-cover"
        />

        {/* Crisp Frosted Specular Inner Rim */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-[inherit] ${innerFrostRing}`}
        />

        {/* Subtle Editorial Corner Whisper */}
        <div className="pointer-events-none absolute top-4 left-5 sm:top-6 sm:left-8 z-10 flex items-baseline gap-2.5">
          <h1 className={`font-display text-base sm:text-lg font-semibold tracking-tight ${titleTextTone}`}>
            Frosthollow
          </h1>
          <span className={`text-xs font-medium ${subtitleTextTone}`} aria-live="polite">
            {SCENE_SUBTITLES[activeScene]}
          </span>
        </div>
      </div>

      {/* Minimalist Floating Bottom Control Bar */}
      <ControlBar
        mode={mode}
        activeScene={activeScene}
        zoom={zoom}
        weather={weather}
        onSelectMode={handleSelectMode}
        onToggleZoom={handleToggleZoom}
        onSelectWeather={handleSelectWeather}
      />
    </main>
  );
}
