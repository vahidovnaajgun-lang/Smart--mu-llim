import {
  AlertTriangle,
  Award,
  ClipboardCheck,
  HeartPulse,
  Volume2,
} from 'lucide-react';
import type { QuizResultState } from '../data/quizQuestions';
import {
  STORY_BEATS,
  type SceneChapter,
  type StoryBeat,
} from '../data/videoScript';

interface CaptionOverlayProps {
  chapter: SceneChapter;
  beat: StoryBeat;
  currentTime: number;
  isPlaying: boolean;
  needsAudioUnlock: boolean;
  canOpenQuiz?: boolean;
  quizResult?: QuizResultState;
  onUnlockAudio: () => void;
  onOpenQuiz?: () => void;
}

export function CaptionOverlay({
  chapter,
  beat,
  currentTime,
  isPlaying,
  needsAudioUnlock,
  canOpenQuiz,
  quizResult,
  onUnlockAudio,
  onOpenQuiz,
}: CaptionOverlayProps) {
  const isWarning = chapter.mood === 'warning';
  const isCelebration = chapter.mood === 'celebration';

  const StateIcon = isWarning
    ? AlertTriangle
    : isCelebration
      ? Award
      : HeartPulse;

  const stateText = isWarning
    ? 'Xəbərdarlıq rejimi'
    : isCelebration
      ? 'Sağlam çağırış'
      : 'Sağlamlıq dərsi';

  // Word-by-word progressive reveal synchronized to Dr. Bot speaking
  const fullText = beat.onScreenText;
  const words = fullText.split(/\s+/);
  const enWords = beat.englishSubtitle.split(/\s+/);
  const beatDuration = Math.max(1, beat.endTime - beat.startTime);
  const elapsedInBeat = Math.max(0, currentTime - beat.startTime);
  const typingWindow = beatDuration * 0.92;
  const progress = Math.min(1, Math.max(0.04, elapsedInBeat / typingWindow));
  const wordCount = Math.min(
    words.length,
    Math.max(1, Math.ceil(words.length * progress)),
  );
  const enWordCount = Math.min(
    enWords.length,
    Math.max(1, Math.ceil(enWords.length * progress)),
  );
  const typedText = words.slice(0, wordCount).join(' ');
  const typedEnglishText = enWords.slice(0, enWordCount).join(' ');
  const isTyping = wordCount < words.length || enWordCount < enWords.length;

  const sceneBeats = STORY_BEATS.filter((b) => b.sceneId === chapter.id);
  const activeBeatIndex = sceneBeats.findIndex((b) => b.id === beat.id);

  return (
    <aside
      aria-live="polite"
      className={`w-full lg:w-[350px] xl:w-[380px] shrink-0 border-b lg:border-b-0 lg:border-r p-4 sm:p-5 lg:p-7 flex flex-col justify-between transition-colors duration-200 z-10 ${
        isWarning
          ? 'bg-slate-900 border-slate-800 text-slate-50'
          : 'bg-slate-50 border-slate-200 text-slate-900'
      }`}
    >
      <div>
        {/* Clean unboxed metadata row */}
        <div
          className={`flex items-center gap-2 text-xs font-medium mb-3 ${
            isWarning ? 'text-amber-300' : 'text-sky-700'
          }`}
        >
          <StateIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{stateText}</span>
          <span aria-hidden="true">·</span>
          <span>Səhnə {chapter.number}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">{chapter.timeRangeLabel}</span>
        </div>

        {/* Chapter Title (Azerbaijani + English) */}
        <div className="mb-4">
          <h1
            className={`font-display text-base sm:text-lg font-extrabold leading-tight ${
              isWarning ? 'text-white' : 'text-slate-950'
            }`}
          >
            {chapter.title}
          </h1>
          <p
            lang="en"
            className={`text-sm sm:text-base font-bold mt-0.5 ${
              isWarning ? 'text-slate-100' : 'text-slate-900'
            }`}
          >
            {chapter.titleEn}
          </p>
        </div>

        {needsAudioUnlock && (
          <button
            type="button"
            onClick={onUnlockAudio}
            className={`mb-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold cursor-pointer whitespace-nowrap transition-colors ${
              isWarning
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'bg-sky-600 text-white hover:bg-sky-700'
            }`}
          >
            <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            Dr. Bot-un səsini başlat
          </button>
        )}

        {/* Progressive Live Speech Text (Azerbaijani) + Synchronized English Subtitle */}
        <div className="space-y-3.5 min-h-[150px] lg:min-h-[210px]">
          <p
            className={`font-display text-xl sm:text-2xl font-extrabold leading-snug tracking-tight ${
              isWarning ? 'text-white' : 'text-slate-950'
            }`}
          >
            {typedText}
            {isTyping && isPlaying && (
              <span
                aria-hidden="true"
                className={`inline-block w-0.5 h-5 align-middle ml-1 ${
                  isWarning ? 'bg-amber-400' : 'bg-sky-600'
                }`}
              />
            )}
          </p>

          <div
            lang="en"
            className={`rounded-xl border px-3.5 py-3 transition-colors ${
              isWarning
                ? 'bg-slate-800/90 border-slate-700 text-amber-50'
                : 'bg-slate-900 border-slate-800 text-white'
            }`}
          >
            <p
              className={`text-xs font-bold uppercase tracking-wider mb-1 ${
                isWarning ? 'text-amber-300' : 'text-sky-300'
              }`}
            >
              EN · English Subtitle
            </p>
            <p className="text-base sm:text-lg font-bold leading-snug">
              {typedEnglishText}
            </p>
          </div>
        </div>

        {/* Completed lines in the current scene (for easy reading) */}
        {sceneBeats.length > 1 && (
          <div
            className={`hidden lg:block mt-5 pt-4 border-t space-y-2 ${
              isWarning ? 'border-slate-800' : 'border-slate-200'
            }`}
          >
            {sceneBeats.map((b, idx) => {
              const isCurrent = idx === activeBeatIndex;
              const isPast = idx < activeBeatIndex;
              return (
                <p
                  key={b.id}
                  className={`text-sm leading-snug transition-colors ${
                    isCurrent
                      ? isWarning
                        ? 'text-amber-300 font-extrabold'
                        : 'text-sky-800 font-extrabold'
                      : isPast
                        ? isWarning
                          ? 'text-slate-200 font-semibold'
                          : 'text-slate-800 font-semibold'
                        : isWarning
                          ? 'text-slate-400 font-medium'
                          : 'text-slate-700 font-medium'
                  }`}
                >
                  {b.headline}
                </p>
              );
            })}
          </div>
        )}

        {canOpenQuiz && onOpenQuiz && (
          <div className="mt-5 pt-4 border-t border-slate-200 flex flex-col gap-2">
            {quizResult?.completed && (
              <p className="font-mono-tabular text-sm font-bold text-emerald-800">
                Nəticə / Score: {quizResult.score} / {quizResult.totalQuestions}
              </p>
            )}
            <button
              type="button"
              onClick={onOpenQuiz}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold bg-sky-600 text-white hover:bg-sky-700 cursor-pointer transition-colors"
            >
              <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              {quizResult?.completed
                ? 'Test nəticəsinə bax · View Result'
                : 'Bilik testini aç · Open Quiz'}
            </button>
          </div>
        )}
      </div>

      {/* Subtle interaction tip */}
      <p
        className={`hidden lg:block pt-4 border-t text-xs leading-relaxed ${
          isWarning
            ? 'border-slate-800 text-slate-400'
            : 'border-slate-100 text-slate-500'
        }`}
      >
        İpucu: 3D əşyaların üzərinə klikləyin və ya Dr. Bot-a yaxından baxmaq
        üçün səhnəni fırladın.
      </p>
    </aside>
  );
}
