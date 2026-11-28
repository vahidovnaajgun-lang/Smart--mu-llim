import { RotateCcw } from 'lucide-react';
import { SCENE_CHAPTERS, type SceneId } from '../data/videoScript';

interface TopBarProps {
  activeSceneId: SceneId;
  isWarningMode: boolean;
  onJumpToScene: (sceneId: SceneId) => void;
  onRestart: () => void;
}

export function TopBar({
  activeSceneId,
  isWarningMode,
  onJumpToScene,
  onRestart,
}: TopBarProps) {
  return (
    <header
      className={`relative shrink-0 z-20 flex items-center justify-between gap-8 px-6 py-3.5 border-b transition-colors duration-200 ${
        isWarningMode
          ? 'bg-slate-900 border-slate-800 text-slate-50'
          : 'bg-slate-50 border-slate-200 text-slate-900'
      }`}
    >
      {/* Zone 1: Bilingual title wordmark */}
      <button
        type="button"
        onClick={() => onJumpToScene('intro')}
        className="text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
      >
        <span
          className={`block font-display text-lg sm:text-xl font-extrabold tracking-tight leading-tight ${
            isWarningMode ? 'text-white' : 'text-slate-950'
          }`}
        >
          Dr. Bot Studiyası
        </span>
        <span
          lang="en"
          className={`block text-xs sm:text-sm font-bold leading-tight mt-0.5 ${
            isWarningMode ? 'text-slate-100' : 'text-slate-900'
          }`}
        >
          Dr. Bot Studio
        </span>
      </button>

      {/* Zone 2: 4 concise single-line scene links */}
      <nav
        aria-label="Video səhnələri"
        className="hidden md:flex items-center gap-6 text-sm font-medium"
      >
        {SCENE_CHAPTERS.map((chapter) => {
          const isActive = chapter.id === activeSceneId;
          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => onJumpToScene(chapter.id)}
              className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                isActive
                  ? isWarningMode
                    ? 'text-amber-400 font-semibold'
                    : 'text-sky-700 font-semibold'
                  : isWarningMode
                    ? 'text-slate-300 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {chapter.number}. {chapter.shortLabel}
              {isActive && (
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-0.5 ${
                    isWarningMode ? 'bg-amber-400' : 'bg-sky-600'
                  }`}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onRestart}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 ${
            isWarningMode
              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 focus-visible:outline-amber-400'
              : 'bg-sky-600 text-white hover:bg-sky-700 focus-visible:outline-sky-600'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Yenidən Başlat
        </button>
      </div>
    </header>
  );
}
