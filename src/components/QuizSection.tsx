import { CheckCircle2, RotateCcw, Trophy, X, XCircle } from 'lucide-react';
import { useState } from 'react';
import {
  HARMFUL_HABITS_QUIZ,
  type QuizResultState,
} from '../data/quizQuestions';

interface QuizSectionProps {
  result: QuizResultState;
  onSelectAnswer: (questionId: string, optionIndex: number) => void;
  onCompleteQuiz: () => void;
  onResetQuiz: () => void;
  onReplayVideo: () => void;
  onClose: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C'];

export function QuizSection({
  result,
  onSelectAnswer,
  onCompleteQuiz,
  onResetQuiz,
  onReplayVideo,
  onClose,
}: QuizSectionProps) {
  const [questionIndex, setQuestionIndex] = useState(() => {
    const firstUnanswered = HARMFUL_HABITS_QUIZ.findIndex(
      (q) => result.answers[q.id] === undefined,
    );
    return firstUnanswered >= 0 ? firstUnanswered : 0;
  });

  const currentQuestion = HARMFUL_HABITS_QUIZ[questionIndex];
  const selectedOption =
    currentQuestion !== undefined
      ? result.answers[currentQuestion.id]
      : undefined;
  const hasAnsweredCurrent = selectedOption !== undefined;
  const isCurrentCorrect =
    hasAnsweredCurrent && selectedOption === currentQuestion.correctIndex;
  const isLastQuestion = questionIndex === HARMFUL_HABITS_QUIZ.length - 1;

  const handleNext = () => {
    if (!hasAnsweredCurrent) return;
    if (isLastQuestion) {
      onCompleteQuiz();
    } else {
      setQuestionIndex((idx) =>
        Math.min(HARMFUL_HABITS_QUIZ.length - 1, idx + 1),
      );
    }
  };

  const handleRetake = () => {
    setQuestionIndex(0);
    onResetQuiz();
  };

  const scoreMessageAz =
    result.score === HARMFUL_HABITS_QUIZ.length
      ? 'Əla nəticə! Zərərli vərdişlərin fəsadlarını tam mənimsədiniz!'
      : result.score >= 2
        ? 'Yaxşı nəticə! Sağlam vərdişləri qorumağa davam edin.'
        : 'Video dərsliyi yenidən izləyib biliklərinizi möhkəmləndirə bilərsiniz.';

  const scoreMessageEn =
    result.score === HARMFUL_HABITS_QUIZ.length
      ? 'Excellent score! You mastered the harms of bad habits!'
      : result.score >= 2
        ? 'Good job! Keep practicing healthy habits every day.'
        : 'You can replay the video lesson to review these healthy rules.';

  return (
    <section
      aria-label="Zərərli vərdişlər üzrə bilik yoxlaması · Bad Habits Quiz"
      className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4 sm:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-2xl rounded-2xl border-2 border-slate-300 bg-slate-50 text-slate-950 shadow-2xl p-5 sm:p-7 my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-300">
          <div>
            <p className="text-sm font-bold text-sky-800 mb-1">
              Dr. Bot Bilik Yoxlaması · Knowledge Check
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 leading-tight">
              {result.completed
                ? 'Test Nəticəniz · Quiz Results'
                : 'Zərərli vərdişlər haqqında 3 sual · 3 Questions'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Testi bağla"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-300 text-slate-800 hover:text-slate-950 hover:bg-slate-200 cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {!result.completed && currentQuestion ? (
          <div className="pt-5">
            {/* Step progress */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-sm font-bold text-slate-900">
                {currentQuestion.habitTopic} ·{' '}
                <span lang="en">{currentQuestion.habitTopicEn}</span>
              </span>
              <span className="font-mono-tabular text-sm font-extrabold text-slate-950 shrink-0">
                Sual / Question {questionIndex + 1} / {HARMFUL_HABITS_QUIZ.length}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-5" aria-hidden="true">
              {HARMFUL_HABITS_QUIZ.map((q, idx) => {
                const answered = result.answers[q.id] !== undefined;
                const active = idx === questionIndex;
                return (
                  <div
                    key={q.id}
                    className={`h-2 rounded-full transition-colors ${
                      active
                        ? 'bg-sky-600'
                        : answered
                          ? 'bg-sky-300'
                          : 'bg-slate-300'
                    }`}
                  />
                );
              })}
            </div>

            {/* Bilingual Question (Large & Bold) */}
            <div className="mb-5 space-y-1.5">
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-950 leading-snug">
                {currentQuestion.question}
              </h3>
              <p
                lang="en"
                className="text-base sm:text-lg font-bold text-slate-900 leading-snug"
              >
                {currentQuestion.questionEn}
              </p>
            </div>

            {/* Bilingual Options (Large & Bold) */}
            <div className="space-y-3">
              {currentQuestion.options.map((optionText, idx) => {
                const optionEn = currentQuestion.optionsEn[idx] ?? '';
                const isSelected = selectedOption === idx;
                const isCorrectOpt = idx === currentQuestion.correctIndex;

                let btnStyle =
                  'border-slate-300 bg-white text-slate-950 hover:border-sky-600 hover:bg-sky-50';
                if (hasAnsweredCurrent) {
                  if (isCorrectOpt) {
                    btnStyle =
                      'border-emerald-600 bg-emerald-50 text-emerald-950';
                  } else if (isSelected) {
                    btnStyle = 'border-rose-500 bg-rose-50 text-rose-950';
                  } else {
                    btnStyle =
                      'border-slate-300 bg-slate-100 text-slate-700';
                  }
                }

                return (
                  <button
                    key={optionText}
                    type="button"
                    disabled={hasAnsweredCurrent}
                    onClick={() => onSelectAnswer(currentQuestion.id, idx)}
                    className={`w-full text-left flex items-start gap-3 p-4 rounded-xl border-2 transition-colors ${
                      hasAnsweredCurrent ? 'cursor-default' : 'cursor-pointer'
                    } ${btnStyle}`}
                  >
                    <span className="font-mono-tabular text-base font-extrabold mt-0.5 shrink-0 text-slate-900">
                      {OPTION_LETTERS[idx]}.
                    </span>
                    <span className="flex-1 space-y-0.5">
                      <span className="block text-base sm:text-lg font-extrabold leading-snug">
                        {optionText}
                      </span>
                      <span
                        lang="en"
                        className="block text-sm sm:text-base font-bold text-slate-800 leading-snug"
                      >
                        {optionEn}
                      </span>
                    </span>
                    {hasAnsweredCurrent && isCorrectOpt && (
                      <CheckCircle2
                        className="w-5 h-5 text-emerald-700 shrink-0 mt-1"
                        aria-hidden="true"
                      />
                    )}
                    {hasAnsweredCurrent && isSelected && !isCorrectOpt && (
                      <XCircle
                        className="w-5 h-5 text-rose-700 shrink-0 mt-1"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Bilingual Feedback + Next CTA */}
            {hasAnsweredCurrent && (
              <div
                className={`mt-4 p-4 rounded-xl border-2 text-sm sm:text-base leading-snug ${
                  isCurrentCorrect
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : 'bg-amber-50 border-amber-300 text-amber-950'
                }`}
              >
                <p className="font-extrabold mb-1">
                  {isCurrentCorrect
                    ? 'Doğrudur! · Correct!'
                    : 'Doğru cavab · Correct answer:'}
                </p>
                <p className="font-bold">{currentQuestion.explanation}</p>
                <p lang="en" className="font-bold text-slate-900 mt-1">
                  {currentQuestion.explanationEn}
                </p>
              </div>
            )}

            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={!hasAnsweredCurrent}
                onClick={handleNext}
                className={`px-6 py-3 rounded-lg text-base font-extrabold transition-colors ${
                  hasAnsweredCurrent
                    ? 'bg-sky-600 text-white hover:bg-sky-700 cursor-pointer'
                    : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}
              >
                {isLastQuestion
                  ? 'Nəticəni göstər · Show Results'
                  : 'Növbəti sual · Next Question'}
              </button>
            </div>
          </div>
        ) : (
          <div className="pt-5">
            {/* Final Score Summary */}
            <div className="flex items-center gap-4 p-4 rounded-xl bg-white border-2 border-slate-300 mb-4">
              <div className="w-12 h-12 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center shrink-0">
                <Trophy className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <p className="font-mono-tabular text-2xl sm:text-3xl font-extrabold text-slate-950">
                  {result.score} / {result.totalQuestions} düzgün · Correct
                </p>
                <p className="text-sm sm:text-base font-bold text-slate-900 mt-1">
                  {scoreMessageAz}
                </p>
                <p
                  lang="en"
                  className="text-sm sm:text-base font-bold text-slate-800 mt-0.5"
                >
                  {scoreMessageEn}
                </p>
              </div>
            </div>

            {/* Bilingual Answer Breakdown */}
            <div className="space-y-2.5 mb-5">
              {HARMFUL_HABITS_QUIZ.map((q, idx) => {
                const userAnswer = result.answers[q.id];
                const correct = userAnswer === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className="flex items-start gap-3 p-3.5 rounded-xl bg-white border border-slate-300"
                  >
                    {correct ? (
                      <CheckCircle2
                        className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircle
                        className="w-5 h-5 text-rose-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm sm:text-base font-extrabold text-slate-950">
                        {idx + 1}. {q.habitTopic} · {q.habitTopicEn}
                      </p>
                      <p className="text-sm font-bold text-slate-900">
                        {q.options[q.correctIndex]}
                      </p>
                      <p lang="en" className="text-sm font-bold text-slate-800">
                        {q.optionsEn[q.correctIndex]}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bilingual Actions */}
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleRetake}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold border-2 border-slate-400 text-slate-950 hover:bg-slate-200 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Testi yenidən keç · Retake Quiz
              </button>
              <button
                type="button"
                onClick={onReplayVideo}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold bg-sky-600 text-white hover:bg-sky-700 cursor-pointer transition-colors"
              >
                Videonu yenidən izlə · Replay Video
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
