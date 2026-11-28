import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { CaptionOverlay } from './components/CaptionOverlay';
import { ControlDock } from './components/ControlDock';
import { QuizSection } from './components/QuizSection';
import { TopBar } from './components/TopBar';
import {
  HARMFUL_HABITS_QUIZ,
  INITIAL_QUIZ_RESULT,
  type QuizResultState,
} from './data/quizQuestions';
import {
  SCENE_CHAPTERS,
  STORY_BEATS,
  TOTAL_DURATION,
  getBeatAtTime,
  getChapterAtTime,
  type PropFocusId,
  type SceneId,
} from './data/videoScript';
import {
  DrBotStage,
  type CameraPreset,
  type DrBotStageHandle,
} from './three/DrBotStage';

const CAMERA_SEQUENCE: CameraPreset[] = ['stage', 'closeup', 'wide'];

export default function App() {
  const stageRef = useRef<DrBotStageHandle | null>(null);

  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState(false);
  const [isDockCollapsed, setIsDockCollapsed] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('stage');
  const [cameraResetNonce, setCameraResetNonce] = useState(0);
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [quizResult, setQuizResult] = useState<QuizResultState>(
    INITIAL_QUIZ_RESULT,
  );

  const activeChapter = getChapterAtTime(currentTime);
  const activeBeat = getBeatAtTime(currentTime);
  const isWarningMode = activeChapter.mood === 'warning';

  const prevBeatIdRef = useRef<string>(activeBeat.id);
  const prevSceneIdRef = useRef<SceneId>(activeChapter.id);
  const isAudioEnabledRef = useRef(isAudioEnabled);
  isAudioEnabledRef.current = isAudioEnabled;
  const needsAudioUnlockRef = useRef(needsAudioUnlock);
  needsAudioUnlockRef.current = needsAudioUnlock;

  // Subscribe to autoplay lock & start speaking Beat 0 right away
  useEffect(() => {
    let cancelled = false;
    soundEngine.setEnabled(true);
    soundEngine.onAutoplayBlockedChange((blocked) => {
      setNeedsAudioUnlock(blocked);
    });
    void soundEngine.speakLine(STORY_BEATS[0].voiceoverLine, 'bright');

    void (async () => {
      for (let i = 1; i < STORY_BEATS.length; i++) {
        if (cancelled) break;
        const b = STORY_BEATS[i];
        const chap = getChapterAtTime(b.startTime + 0.05);
        await soundEngine.preloadLineAsync(b.voiceoverLine, chap.mood);
      }
    })();

    const handleFirstGesture = () => {
      if (soundEngine.isAutoplayBlocked() && soundEngine.hasPendingReplay()) {
        void soundEngine.unlockAndReplay();
      }
    };
    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });
    return () => {
      cancelled = true;
      soundEngine.onAutoplayBlockedChange(null);
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, []);

  // Advance timeline in calm lockstep with Dr. Bot's spoken sentences (no mid-sentence cutoffs)
  useEffect(() => {
    if (!isPlaying) {
      setIsSpeaking(false);
      return;
    }
    let lastTs = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.1);
      lastTs = now;

      if (!isAudioEnabledRef.current) {
        setIsSpeaking(true);
        setCurrentTime((prev) => {
          const next = prev + dt * 0.78;
          if (next >= TOTAL_DURATION) {
            setIsPlaying(false);
            setIsQuizOpen(true);
            return TOTAL_DURATION;
          }
          return next;
        });
        rafId = requestAnimationFrame(step);
        return;
      }

      const speech = soundEngine.getSpeechState();
      const speakingNow = speech.phase === 'playing';
      setIsSpeaking((prev) => (prev === speakingNow ? prev : speakingNow));

      // Wait calmly at current position if browser hasn't unlocked initial audio yet
      if (needsAudioUnlockRef.current || speech.phase === 'blocked') {
        rafId = requestAnimationFrame(step);
        return;
      }

      // Hold gently inside the active beat while audio is loading
      if (speech.phase === 'loading') {
        rafId = requestAnimationFrame(step);
        return;
      }

      setCurrentTime((prev) => {
        const beat = getBeatAtTime(prev);
        if (beat.id !== prevBeatIdRef.current) {
          return prev;
        }
        const beatSpan = Math.max(0.5, beat.endTime - beat.startTime);

        if (speech.phase === 'playing') {
          if (speech.progress !== null) {
            const target =
              beat.startTime + speech.progress * Math.max(0.2, beatSpan - 0.12);
            return Math.min(beat.endTime - 0.08, Math.max(prev, target));
          }
          return Math.min(beat.endTime - 0.08, prev + dt * 0.55);
        }

        // speech.phase === 'idle': sentence completed — glide to beat end + calm 0.65s pause
        const pausedSec = speech.endedAt > 0 ? (now - speech.endedAt) / 1000 : 1;
        if (pausedSec < 0.65) {
          return Math.min(beat.endTime - 0.02, prev + dt * 1.5);
        }

        if (beat.endTime >= TOTAL_DURATION - 0.05) {
          setIsPlaying(false);
          setIsQuizOpen(true);
          return TOTAL_DURATION;
        }
        return beat.endTime + 0.02;
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  // Synchronized audio cues & Azerbaijani voiceover on natural beat/scene transition
  useEffect(() => {
    const sceneChanged = prevSceneIdRef.current !== activeChapter.id;
    const beatChanged = prevBeatIdRef.current !== activeBeat.id;

    if (sceneChanged) {
      prevSceneIdRef.current = activeChapter.id;
      if (isAudioEnabled) {
        soundEngine.playSceneCue(activeChapter.id);
      }
    }

    if (beatChanged) {
      prevBeatIdRef.current = activeBeat.id;
      if (isAudioEnabled && isPlaying) {
        if (activeChapter.id === 'rules') {
          soundEngine.playSparkle();
        }
        void soundEngine.speakLine(activeBeat.voiceoverLine, activeChapter.mood);

        const curIdx = STORY_BEATS.findIndex((b) => b.id === activeBeat.id);
        const nextBeat = STORY_BEATS[curIdx + 1];
        if (nextBeat) {
          const nextChap = getChapterAtTime(nextBeat.startTime + 0.05);
          soundEngine.preloadLine(nextBeat.voiceoverLine, nextChap.mood);
        }
      }
    }
  }, [
    activeChapter.id,
    activeChapter.mood,
    activeBeat.id,
    activeBeat.voiceoverLine,
    isAudioEnabled,
    isPlaying,
  ]);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      const next = !prev;
      if (next) {
        const atEnd = currentTime >= TOTAL_DURATION - 0.1;
        const targetT = atEnd ? 0 : currentTime;
        const beat = getBeatAtTime(targetT);
        const chap = getChapterAtTime(targetT);
        if (atEnd) {
          prevBeatIdRef.current = beat.id;
          prevSceneIdRef.current = chap.id;
          setCurrentTime(0);
          setIsQuizOpen(false);
        }
        if (isAudioEnabled) {
          void soundEngine.speakLine(beat.voiceoverLine, chap.mood);
        }
      } else {
        soundEngine.stopSpeech();
      }
      return next;
    });
  }, [currentTime, isAudioEnabled]);

  const handleRestart = useCallback(() => {
    const firstBeat = STORY_BEATS[0];
    prevBeatIdRef.current = firstBeat.id;
    prevSceneIdRef.current = 'intro';
    setIsQuizOpen(false);
    setCurrentTime(0);
    setIsPlaying(true);
    setCameraPreset('stage');
    setCameraResetNonce((n) => n + 1);
    if (isAudioEnabled) {
      soundEngine.playSceneCue('intro');
      void soundEngine.speakLine(firstBeat.voiceoverLine, 'bright');
    }
  }, [isAudioEnabled]);

  const handleSeek = useCallback(
    (time: number) => {
      const clamped = Math.max(0, Math.min(TOTAL_DURATION, time));
      const beat = getBeatAtTime(clamped);
      const chap = getChapterAtTime(clamped);
      prevBeatIdRef.current = beat.id;
      prevSceneIdRef.current = chap.id;
      setCurrentTime(clamped);
      if (clamped >= TOTAL_DURATION - 0.05) {
        setIsPlaying(false);
        setIsQuizOpen(true);
        return;
      }
      setIsQuizOpen(false);
      if (isAudioEnabled && isPlaying) {
        void soundEngine.speakLine(beat.voiceoverLine, chap.mood);
      }
    },
    [isAudioEnabled, isPlaying],
  );

  const handleJumpToScene = useCallback(
    (sceneId: SceneId) => {
      const chap = SCENE_CHAPTERS.find((c) => c.id === sceneId);
      if (!chap) return;
      const targetT = chap.startTime + 0.05;
      const beat = getBeatAtTime(targetT);
      prevBeatIdRef.current = beat.id;
      prevSceneIdRef.current = chap.id;
      setIsQuizOpen(false);
      setCurrentTime(targetT);
      setIsPlaying(true);
      setCameraPreset(sceneId === 'finale' ? 'closeup' : 'stage');
      setCameraResetNonce((n) => n + 1);
      if (isAudioEnabled) {
        soundEngine.playSceneCue(sceneId);
        void soundEngine.speakLine(beat.voiceoverLine, chap.mood);
      }
    },
    [isAudioEnabled],
  );

  const handleSelectProp = useCallback(
    (propFocus: PropFocusId) => {
      if (propFocus === 'none') return;
      const matchingBeat = STORY_BEATS.find((b) => b.propFocus === propFocus);
      if (!matchingBeat) return;
      const targetT = matchingBeat.startTime + 0.05;
      const chap = getChapterAtTime(targetT);
      prevBeatIdRef.current = matchingBeat.id;
      prevSceneIdRef.current = chap.id;
      setIsQuizOpen(false);
      setCurrentTime(targetT);
      setIsPlaying(true);
      if (isAudioEnabled) {
        soundEngine.playSparkle();
        void soundEngine.speakLine(matchingBeat.voiceoverLine, chap.mood);
      }
    },
    [isAudioEnabled],
  );

  const handleToggleAudio = useCallback(() => {
    setIsAudioEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      if (next) {
        soundEngine.playSceneCue(activeChapter.id);
        if (isPlaying) {
          void soundEngine.speakLine(activeBeat.voiceoverLine, activeChapter.mood);
        }
      }
      return next;
    });
  }, [activeChapter.id, activeChapter.mood, activeBeat.voiceoverLine, isPlaying]);

  const handleUnlockAudio = useCallback(() => {
    if (currentTime < STORY_BEATS[0].endTime) {
      setCurrentTime(0);
    }
    void soundEngine.unlockAndReplay();
  }, [currentTime]);

  const handleCycleCamera = useCallback(() => {
    setCameraPreset((prev) => {
      const idx = CAMERA_SEQUENCE.indexOf(prev);
      return CAMERA_SEQUENCE[(idx + 1) % CAMERA_SEQUENCE.length];
    });
    setCameraResetNonce((n) => n + 1);
  }, []);

  const handleSnapshot = useCallback(() => {
    const dataUrl = stageRef.current?.captureSnapshot();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `dr-bot-${activeChapter.id}.png`;
    link.click();
  }, [activeChapter.id]);

  const handleSelectQuizAnswer = useCallback(
    (questionId: string, optionIndex: number) => {
      const q = HARMFUL_HABITS_QUIZ.find((item) => item.id === questionId);
      if (!q) return;
      if (isAudioEnabled) {
        if (optionIndex === q.correctIndex) {
          soundEngine.playSparkle();
        } else {
          soundEngine.playTone(280, 0.18, 'triangle', 0.05);
        }
      }
      setQuizResult((prev) => {
        const nextAnswers = { ...prev.answers, [questionId]: optionIndex };
        const nextScore = HARMFUL_HABITS_QUIZ.reduce(
          (acc, item) =>
            acc + (nextAnswers[item.id] === item.correctIndex ? 1 : 0),
          0,
        );
        return {
          ...prev,
          answers: nextAnswers,
          score: nextScore,
          totalQuestions: HARMFUL_HABITS_QUIZ.length,
        };
      });
    },
    [isAudioEnabled],
  );

  const handleCompleteQuiz = useCallback(() => {
    setQuizResult((prev) => {
      if (isAudioEnabled && prev.score >= 2) {
        soundEngine.playSceneCue('finale');
      }
      return {
        ...prev,
        completed: true,
        completedAt: Date.now(),
      };
    });
  }, [isAudioEnabled]);

  const handleResetQuiz = useCallback(() => {
    setQuizResult(INITIAL_QUIZ_RESULT);
  }, []);

  // Keyboard shortcuts: Space (Play/Pause), H (Hide/Show HUD)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === 'Space' && !isQuizOpen) {
        e.preventDefault();
        handleTogglePlay();
      } else if ((e.key === 'h' || e.key === 'H') && !isQuizOpen) {
        setIsDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, isQuizOpen]);

  return (
    <main className="relative w-screen h-screen flex flex-col overflow-hidden select-none">
      {/* Minimal 3-Zone Top Bar */}
      <TopBar
        activeSceneId={activeChapter.id}
        isWarningMode={isWarningMode}
        onJumpToScene={handleJumpToScene}
        onRestart={handleRestart}
      />

      {/* Two-Zone Stage: Side Typewriter Script (Always Visible) + Unobstructed 3D Viewport */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        <CaptionOverlay
          chapter={activeChapter}
          beat={activeBeat}
          currentTime={currentTime}
          isPlaying={isPlaying}
          needsAudioUnlock={isAudioEnabled && needsAudioUnlock}
          canOpenQuiz={currentTime >= TOTAL_DURATION - 0.1 && !isQuizOpen}
          quizResult={quizResult}
          onUnlockAudio={handleUnlockAudio}
          onOpenQuiz={() => setIsQuizOpen(true)}
        />

        <div className="relative flex-1 min-h-0">
          <DrBotStage
            ref={stageRef}
            sceneId={activeChapter.id}
            propFocus={activeBeat.propFocus}
            isPlaying={isPlaying}
            isSpeaking={isSpeaking}
            cameraPreset={cameraPreset}
            cameraResetNonce={cameraResetNonce}
            onSelectProp={handleSelectProp}
          />

          {/* Collapsible Unified Bottom Control Dock */}
          <ControlDock
            currentTime={currentTime}
            isPlaying={isPlaying}
            isAudioEnabled={isAudioEnabled}
            isCollapsed={isDockCollapsed}
            isWarningMode={isWarningMode}
            activeSceneId={activeChapter.id}
            cameraPreset={cameraPreset}
            onTogglePlay={handleTogglePlay}
            onRestart={handleRestart}
            onSeek={handleSeek}
            onJumpToScene={handleJumpToScene}
            onToggleAudio={handleToggleAudio}
            onToggleCollapse={() => setIsDockCollapsed((c) => !c)}
            onCycleCamera={handleCycleCamera}
            onSnapshot={handleSnapshot}
          />

          {isQuizOpen && (
            <QuizSection
              result={quizResult}
              onSelectAnswer={handleSelectQuizAnswer}
              onCompleteQuiz={handleCompleteQuiz}
              onResetQuiz={handleResetQuiz}
              onReplayVideo={handleRestart}
              onClose={() => setIsQuizOpen(false)}
            />
          )}
        </div>
      </div>
    </main>
  );
}
