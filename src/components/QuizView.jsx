import { useState, useRef, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import { CheckCircle, Trophy, ThumbsUp, Flame as FlameIcon } from 'lucide-react';
import { pluralBall } from '../utils/plural';
import Confetti from './Confetti';

const mdPlugins = { remarkPlugins: [remarkGfm, remarkMath], rehypePlugins: [rehypeKatex] };

export default function QuizView({ lesson, lessonProgress, onSave, onComplete, onBackToTheory, savedState, onStateChange }) {
  const s = savedState;
  const [currentQ, _setCurrentQ] = useState(s?.currentQ ?? 0);
  const [selected, _setSelected] = useState(s?.selected ?? null);
  const [checked, _setChecked] = useState(s?.checked ?? false);
  const [score, _setScore] = useState(s?.score ?? 0);
  const [finished, _setFinished] = useState(s?.finished ?? false);
  const [streak, _setStreak] = useState(s?.streak ?? 0);
  const bestStreak = useRef(s?.bestStreak ?? 0);
  const stateRef = useRef({ currentQ: s?.currentQ ?? 0, selected: s?.selected ?? null, checked: s?.checked ?? false, score: s?.score ?? 0, finished: s?.finished ?? false, streak: s?.streak ?? 0 });

  const sync = useCallback(() => {
    if (onStateChange) {
      onStateChange({ ...stateRef.current, bestStreak: bestStreak.current });
    }
  }, [onStateChange]);

  const setCurrentQ = useCallback((v) => { _setCurrentQ(v); const val = typeof v === 'function' ? v(stateRef.current.currentQ) : v; stateRef.current.currentQ = val; sync(); }, [sync]);
  const setSelected = useCallback((v) => { _setSelected(v); stateRef.current.selected = v; sync(); }, [sync]);
  const setChecked = useCallback((v) => { _setChecked(v); stateRef.current.checked = v; sync(); }, [sync]);
  const setScore = useCallback((v) => { _setScore(v); const val = typeof v === 'function' ? v(stateRef.current.score) : v; stateRef.current.score = val; sync(); }, [sync]);
  const setFinished = useCallback((v) => { _setFinished(v); stateRef.current.finished = v; sync(); }, [sync]);
  const setStreak = useCallback((v) => { _setStreak(v); stateRef.current.streak = v; sync(); }, [sync]);

  const quiz = lesson.quiz || [];
  const attempts = lessonProgress?.quizAttempts || 0;
  const canRetake = attempts < 2 && score < quiz.length;
  const prevBest = lessonProgress?.quizPoints || 0;

  if (quiz.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3" style={{ background: 'var(--color-success-bg)' }}>
          <CheckCircle size={24} color="var(--color-success)" />
        </div>
        <p className="font-semibold mb-1" style={{ color: 'var(--color-ink)' }}>
          Тест не нужен
        </p>
        <p className="text-sm mb-5" style={{ color: 'var(--color-ink-muted)' }}>
          Для этого занятия тест не предусмотрен — переходи к задачам!
        </p>
        <button onClick={() => onComplete(0, 0)} className="btn-primary">
          Перейти к задачам
        </button>
      </div>
    );
  }

  if (attempts >= 2 && !finished) {
    const bestScore = lessonProgress?.quizScore || 0;
    const total = lessonProgress?.quizTotal || quiz.length;
    return (
      <div className="text-center py-12">
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: 'var(--color-success-bg)' }}>
          <CheckCircle size={28} color="var(--color-success)" />
        </div>
        <h2 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-ink)' }}>
          Тест уже пройден
        </h2>
        <p className="text-lg mb-1" style={{ color: 'var(--color-ink-muted)' }}>
          Лучший результат: <span className="font-bold" style={{ color: 'var(--color-cta)' }}>{bestScore}</span> из {total}
        </p>
        <p className="text-sm mb-2" style={{ color: 'var(--color-ink-faint)' }}>
          +{prevBest} {pluralBall(prevBest)}
        </p>
        <p className="mb-8" style={{ color: 'var(--color-ink-faint)' }}>Обе попытки использованы</p>
        <button onClick={() => onComplete(bestScore, total)} className="btn-primary">
          Далее: задачи
        </button>
      </div>
    );
  }

  const q = quiz[currentQ];
  const isCorrect = selected === q?.correct;

  const handleCheck = () => {
    if (selected === null) return;
    setChecked(true);
    const correct = isCorrect;
    const newScore = correct ? score + 1 : score;
    if (correct) {
      setScore((s) => s + 1);
      const newStreak = streak + 1;
      setStreak(newStreak);
      if (newStreak > bestStreak.current) bestStreak.current = newStreak;
    } else {
      setStreak(0);
    }
    // Save progress immediately on last question
    if (currentQ + 1 >= quiz.length) {
      onSave(newScore, quiz.length);
    }
  };

  const handleNext = () => {
    if (currentQ + 1 >= quiz.length) {
      setFinished(true);
    } else {
      setCurrentQ((c) => c + 1);
      setSelected(null);
      setChecked(false);
    }
  };

  const handleRetake = () => {
    setCurrentQ(0);
    setSelected(null);
    setChecked(false);
    setScore(0);
    setFinished(false);
  };

  if (finished) {
    const pct = Math.round((score / quiz.length) * 100);
    const pts = pct >= 100 ? 3 : pct >= 75 ? 2 : pct >= 50 ? 1 : 0;
    const isLow = pct < 50;
    const improved = pts > prevBest;
    const attemptNum = attempts + 1;

    return (
      <div className="text-center py-12">
        {score === quiz.length && <Confetti />}
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3 animate-bounce-in" style={{ background: score === quiz.length ? 'var(--color-cta-bg)' : score >= quiz.length / 2 ? 'var(--color-success-bg)' : 'var(--color-purple-bg)' }}>
          {score === quiz.length ? <Trophy size={28} color="var(--color-cta)" /> : score >= quiz.length / 2 ? <ThumbsUp size={28} color="var(--color-success)" /> : <FlameIcon size={28} color="var(--color-purple)" />}
        </div>
        <h2 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-ink)' }}>
          Тест пройден!
        </h2>
        <p className="text-lg mb-1" style={{ color: 'var(--color-ink-muted)' }}>
          Результат: <span className="font-bold" style={{ color: 'var(--color-cta)' }}>{score}</span> из {quiz.length}
        </p>
        <p className="text-sm mb-1" style={{ color: 'var(--color-ink-faint)' }}>
          +{Math.max(pts, prevBest)} {pluralBall(Math.max(pts, prevBest))} за тест
          {attemptNum > 1 && improved && ' (улучшено!)'}
        </p>
        {attemptNum === 1 && score < quiz.length && (
          <p className="text-xs mb-1" style={{ color: 'var(--color-ink-faint)' }}>
            Осталась 1 попытка пересдать
          </p>
        )}
        <p className="mb-8" style={{ color: 'var(--color-ink-faint)' }}>
          {score === quiz.length
            ? 'Отлично! Ты прекрасно разобралась в теории!'
            : score >= quiz.length / 2
              ? 'Хороший результат! Можно переходить к задачам.'
              : 'Стоит перечитать теорию перед задачами.'}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {isLow && onBackToTheory && (
            <button onClick={onBackToTheory} className="btn-secondary">
              ← Перечитать теорию
            </button>
          )}
          {attemptNum === 1 && score < quiz.length && (
            <button
              onClick={handleRetake}
              className="btn-secondary"
              style={{ background: 'var(--color-cta-bg)', color: 'var(--color-cta-hover)' }}
            >
              Пересдать тест
            </button>
          )}
          <button onClick={() => onComplete(score, quiz.length)} className="btn-primary">
            Далее: задачи
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <span className="text-sm" style={{ color: 'var(--color-ink-faint)' }}>
            Вопрос {currentQ + 1} из {quiz.length}
            {attempts === 1 && <span className="ml-2" style={{ color: 'var(--color-cta)' }}>(попытка 2/2)</span>}
          </span>
          {streak >= 2 && (
            <span
              className="flex items-center gap-0.5 text-sm font-bold animate-bounce-in"
              style={{ color: streak >= 4 ? 'var(--color-cta-hover)' : streak >= 3 ? 'var(--color-cta)' : 'var(--color-cta-light)' }}
            >
              <FlameIcon size={14} fill="currentColor" />×{streak}
            </span>
          )}
        </div>
        <div className="flex gap-1.5">
          {quiz.map((_, i) => (
            <div
              key={i}
              className="w-2 h-2 rounded-full transition-all duration-300"
              style={{
                background: i < currentQ
                  ? 'var(--color-cta)'
                  : i === currentQ
                    ? 'var(--color-cta-light)'
                    : 'var(--color-border)',
              }}
            />
          ))}
        </div>
      </div>

      <div className="text-lg font-semibold mb-6 prose prose-slate max-w-none" style={{ color: 'var(--color-ink)' }}>
        <ReactMarkdown {...mdPlugins}>{q.question}</ReactMarkdown>
      </div>

      <div className="space-y-3 mb-6">
        {q.options.map((opt, i) => {
          let bg = 'var(--color-surface)';
          let border = 'var(--color-border)';
          let shadow = 'var(--shadow-card)';

          if (checked && i === q.correct) {
            bg = 'var(--color-success-bg)'; border = 'var(--color-success)';
          } else if (checked && i === selected && !isCorrect) {
            bg = 'var(--color-error-bg)'; border = 'var(--color-error)';
          } else if (!checked && i === selected) {
            bg = 'var(--color-cta-bg)'; border = 'var(--color-cta-light)'; shadow = '0 0 0 2px rgba(249,115,22,0.2)';
          }

          return (
            <button
              key={i}
              onClick={() => !checked && setSelected(i)}
              disabled={checked}
              className="w-full text-left p-4 rounded-xl transition-all duration-200"
              style={{
                background: bg,
                border: `2px solid ${border}`,
                boxShadow: shadow,
                cursor: checked ? 'default' : 'pointer',
              }}
            >
              <span className="prose prose-sm max-w-none" style={{ color: 'var(--color-ink)' }}>
                <ReactMarkdown {...mdPlugins}>{opt}</ReactMarkdown>
              </span>
            </button>
          );
        })}
      </div>

      {checked && q.explanation && (
        <div
          className={`p-4 rounded-xl mb-4 ${isCorrect ? 'animate-bounce-in' : 'animate-shake'}`}
          style={{
            background: isCorrect ? 'var(--color-success-bg)' : 'var(--color-error-bg)',
            color: isCorrect ? 'var(--color-success-text)' : 'var(--color-error-text)',
          }}
        >
          <span className="font-semibold">{isCorrect ? 'Верно! ' : 'Неверно. '}</span>
          <span className="prose prose-sm max-w-none inline">
            <ReactMarkdown {...mdPlugins}>{q.explanation}</ReactMarkdown>
          </span>
        </div>
      )}

      <div className="flex items-center justify-between">
        {onBackToTheory && (
          <button
            onClick={onBackToTheory}
            className="text-sm transition-colors duration-200"
            style={{ color: 'var(--color-ink-faint)' }}
          >
            ← К теории
          </button>
        )}
        <div className="ml-auto">
          {!checked ? (
            <button
              onClick={handleCheck}
              disabled={selected === null}
              className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Проверить
            </button>
          ) : (
            <button onClick={handleNext} className="btn-primary">
              {currentQ + 1 >= quiz.length ? 'Результат' : 'Дальше'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
