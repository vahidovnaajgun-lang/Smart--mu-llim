import {
  Camera,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  SCENE_CHAPTERS,
  TOTAL_DURATION,
  formatTimecode,
  type SceneId,
} from '../data/videoScript';
import type { CameraPreset } from '../three/DrBotStage';

interface ControlDockProps {
  currentTime: number;
  isPlaying: boolean;
  isAudioEnabled: boolean;
  isCollapsed: boolean;
  isWarningMode: boolean;
  activeSceneId: SceneId;
  cameraPreset: CameraPreset;
  onTogglePlay: () => void;
  onRestart: () => void;
  onSeek: (time: number) => void;
  onJumpToScene: (sceneId: SceneId) => void;
  onToggleAudio: () => void;
  onToggleCollapse: () => void;
  onCycleCamera: () => void;
  onSnapshot: () => void;
}

const CAMERA_LABELS: Record<CameraPreset, string> = {
  stage: 'Mərkəz',
  closeup: 'Yaxın',
  wide: 'Geniş',
};

export function ControlDock({
  currentTime,
  isPlaying,
  isAudioEnabled,
  isCollapsed,
  isWarningMode,
  activeSceneId,
  cameraPreset,
  onTogglePlay,
  onRestart,
  onSeek,
  onJumpToScene,
  onToggleAudio,
  onToggleCollapse,
  onCycleCamera,
  onSnapshot,
}: ControlDockProps) {
  const progressPct = Math.min(100, Math.max(0, (currentTime / TOTAL_DURATION) * 100));

  return (
    <div
      className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(860px,94%)] transition-transform duration-300 ease-out ${
        isCollapsed ? 'translate-y-[calc(100%+12px)]' : 'translate-y-0'
      }`}
    >
      {/* Attached Collapse / Expand Tab */}
      <div className="flex justify-center mb-1.5">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!isCollapsed}
          title="İdarəetmə panelini gizlət / göstər (H)"
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 ${
            isWarningMode
              ? 'bg-slate-900/95 border-slate-700 text-slate-200 hover:text-white focus-visible:outline-amber-400'
              : 'bg-white/95 border-slate-200 text-slate-700 hover:text-slate-950 focus-visible:outline-sky-600'
          } ${isCollapsed ? '-translate-y-12 shadow-md' : ''}`}
        >
          {isCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              Paneli göstər
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              Gizlət
            </>
          )}
        </button>
      </div>

      {/* Main Consolidated Control Bar */}
      <div
        className={`rounded-2xl border p-3.5 shadow-xl transition-colors duration-200 ${
          isWarningMode
            ? 'bg-slate-900/95 border-slate-800 text-slate-100'
            : 'bg-white/95 border-slate-200 text-slate-900'
        }`}
      >
        {/* Interactive Timeline + Chapter Markers */}
        <div className="mb-3">
          <div className="flex items-center justify-between gap-2 mb-1.5 text-xs">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {SCENE_CHAPTERS.map((chap) => {
                const active = chap.id === activeSceneId;
                return (
                  <button
                    key={chap.id}
                    type="button"
                    onClick={() => onJumpToScene(chap.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                      active
                        ? chap.mood === 'warning'
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'bg-sky-600 text-white font-semibold'
                        : isWarningMode
                          ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    {chap.shortLabel} · {chap.timeRangeLabel}
                  </button>
                );
              })}
            </div>
            <span
              className={`font-mono-tabular text-xs font-semibold shrink-0 ${
                isWarningMode ? 'text-amber-300' : 'text-slate-700'
              }`}
            >
              {formatTimecode(currentTime)} / {formatTimecode(TOTAL_DURATION)}
            </span>
          </div>

          <label className="sr-only" htmlFor="timeline-scrubber">
            Video vaxt xətti
          </label>
          <div className="relative flex items-center h-5">
            <div
              className={`w-full h-2 rounded-full overflow-hidden ${
                isWarningMode ? 'bg-slate-800' : 'bg-slate-200'
              }`}
            >
              <div
                className={`h-full transition-[width] duration-75 ${
                  isWarningMode ? 'bg-amber-500' : 'bg-sky-600'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <input
              id="timeline-scrubber"
              type="range"
              min={0}
              max={TOTAL_DURATION}
              step={0.1}
              value={currentTime}
              onChange={(e) => onSeek(Number(e.target.value))}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isWarningMode
                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 focus-visible:outline-amber-400'
                  : 'bg-sky-600 text-white hover:bg-sky-700 focus-visible:outline-sky-600'
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Dayandır
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Oynat
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onRestart}
              aria-label="Əvvəldən başlat"
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                isWarningMode
                  ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Yenidən
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleAudio}
              aria-pressed={isAudioEnabled}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                isAudioEnabled
                  ? isWarningMode
                    ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                    : 'bg-sky-50 border-sky-300 text-sky-800'
                  : isWarningMode
                    ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {isAudioEnabled ? (
                <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              {isAudioEnabled ? 'Səs açıq' : 'Səs bağlı'}
            </button>

            <button
              type="button"
              onClick={onCycleCamera}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                isWarningMode
                  ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Video className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Kamera: {CAMERA_LABELS[cameraPreset]}
            </button>

            <button
              type="button"
              onClick={onSnapshot}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                isWarningMode
                  ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Kadr çək
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
