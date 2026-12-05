import { useState, useRef, useCallback } from 'react';
import { Star, Lightbulb, Check, X, Flame, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';
import { pluralBall } from '../utils/plural';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import { checkAnswer } from '../utils/checkAnswer';

const HINT_MAP = {
  integer: 'Введи целое число',
  number: 'Введи число',
  fraction: 'Введи дробь, например 3/4',
  expression: 'Введи выражение, например 2x+1',
  text: 'Введи ответ словом',
};

function getAnswerHint(task) {
  if (task.type === 'choice' || task.type === 'proof') return null;

  const count = getAnswerCount(task);

  // Explicit format
  if (task.answerFormat) {
    return HINT_MAP[task.answerFormat] || task.answerFormat;
  }

  // Auto-detect from answer
  const answers = Array.isArray(task.answer) ? task.answer : [task.answer];
  if (!answers[0] && answers[0] !== 0) return null;

  const allIntegers = answers.every((a) => /^-?\d+$/.test(String(a).trim()));
  const allNumbers = answers.every((a) => /^-?\d+([.,]\d+)?$/.test(String(a).trim()));
  const allFractions = answers.every((a) => /^-?\d+\/\d+$/.test(String(a).trim()));

  if (allFractions) return count > 1 ? 'Введи дроби, например 3/4' : 'Введи дробь, например 3/4';
  if (allIntegers) return count > 1 ? 'Введи числа' : 'Введи число';
  if (allNumbers) return count > 1 ? 'Введи числа' : 'Введи число';
  return 'Введи краткий ответ';
}

function getAnswerCount(task) {
  if (task.answerCount) return task.answerCount;
  if (Array.isArray(task.answer)) return task.answer.length;
  return 1;
}

function getAnswerLabels(task, count) {
  if (task.answerLabels) return task.answerLabels;
  if (count === 1) return null;
  return Array.from({ length: count }, (_, i) => `Ответ ${i + 1}`);
}

const inputStyle = {
  background: 'var(--color-surface)',
  border: '2px solid var(--color-border)',
  color: 'var(--color-ink)',
  boxShadow: 'var(--shadow-card)',
};

function handleFocus(e) {
  e.target.style.borderColor = 'var(--color-cta-light)';
  e.target.style.boxShadow = '0 0 0 3px rgba(249,115,22,0.15)';
}
function handleBlur(e) {
  e.target.style.borderColor = 'var(--color-border)';
  e.target.style.boxShadow = 'var(--shadow-card)';
}

export default function TaskView({ lesson, lessonProgress, onTaskComplete, onAllDone }) {
  const tasks = lesson.tasks || [];

  const firstUnsolved = tasks.findIndex((t) => !lessonProgress?.tasks?.[t.id]);
  const initialIdx = firstUnsolved >= 0 ? firstUnsolved : 0;

  const [currentIdx, setCurrentIdx] = useState(initialIdx);
  const [userAnswers, setUserAnswers] = useState(() => {
    const count = getAnswerCount(tasks[initialIdx] || {});
    return Array(count).fill('');
  });
  const [result, setResult] = useState(null);
  const [hintLevel, setHintLevel] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [hintUsed, setHintUsed] = useState(false);
  const [streak, setStreak] = useState(0);
  const bestStreak = useRef(0);

  if (tasks.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3" style={{ background: 'var(--color-brand-bg)' }}>
          <Star size={24} color="var(--color-brand)" />
        </div>
        <p className="font-semibold mb-1" style={{ color: 'var(--color-ink)' }}>
          Задачи скоро появятся
        </p>
        <p className="text-sm mb-5" style={{ color: 'var(--color-ink-muted)' }}>
          А пока можно повторить теорию!
        </p>
        <button onClick={onAllDone} className="btn-primary">
          Завершить занятие
        </button>
      </div>
    );
  }

  const task = tasks[currentIdx];
  const taskDone = lessonProgress?.tasks?.[task.id];
  const answerCount = getAnswerCount(task);
  const labels = getAnswerLabels(task, answerCount);
  const hint = getAnswerHint(task);
  const isMulti = answerCount > 1;

  // Hints: support both single `hint` and multi-level `hints[]`
  const allHints = task.hints && task.hints.length > 0 ? task.hints : task.hint ? [task.hint] : [];
  const totalHints = allHints.length;
  const hintPenalty = hintLevel === 0 ? 1 : hintLevel === 1 ? 0.75 : hintLevel === 2 ? 0.5 : 0.25;

  // Level badge config
  const LEVEL_CONFIG = {
    A: { label: 'базовый', color: 'var(--color-success)', bg: 'var(--color-success-bg)' },
    B: { label: 'средний', color: 'var(--color-cta)', bg: 'var(--color-cta-bg)' },
    C: { label: 'олимпиадный', color: 'var(--color-purple)', bg: 'var(--color-purple-bg)' },
  };
  const levelInfo = task.level ? LEVEL_CONFIG[task.level] : null;

  // For choice tasks, keep single string behavior
  const userAnswer = isMulti ? userAnswers : userAnswers[0];

  const updateAnswer = (idx, value) => {
    setUserAnswers((prev) => {
      const next = [...prev];
      next[idx] = value;
      return next;
    });
  };

  const allFilled = isMulti
    ? userAnswers.every((a) => a.trim())
    : userAnswers[0].trim();

  const handleCheck = () => {
    if (task.type === 'proof') {
      setShowSolution(true);
      return;
    }
    let correct;
    if (task.type === 'choice') {
      // For choice tasks, determine the correct option index
      let correctIdx;
      if (task.correct != null) {
        correctIdx = task.correct;
      } else {
        // First try matching answer as literal text in options
        const textIdx = task.options?.indexOf(task.answer) ?? -1;
        if (textIdx >= 0) {
          correctIdx = textIdx;
        } else {
          // Fall back to treating answer as a numeric index
          const parsed = parseInt(task.answer, 10);
          correctIdx = (!isNaN(parsed) && parsed >= 0 && parsed < (task.options?.length || 0))
            ? parsed : -1;
        }
      }
      correct = parseInt(userAnswers[0], 10) === correctIdx;
    } else {
      const toCheck = isMulti ? userAnswers : userAnswers[0];
      correct = checkAnswer(toCheck, task.answer);
    }
    if (correct) {
      setResult('correct');
      const newStreak = streak + 1;
      setStreak(newStreak);
      if (newStreak > bestStreak.current) bestStreak.current = newStreak;
      const pts = hintUsed ? Math.max(1, Math.floor(task.points * hintPenalty)) : task.points;
      onTaskComplete(lesson.id, task.id, pts, true);
    } else {
      setResult('wrong');
      setStreak(0);
      onTaskComplete(lesson.id, task.id, 0, false);
    }
  };

  const handleProofSelfCheck = (correct) => {
    const pts = correct ? (hintUsed ? Math.max(1, Math.floor(task.points * hintPenalty)) : task.points) : 0;
    onTaskComplete(lesson.id, task.id, pts, correct);
    if (correct) {
      const newStreak = streak + 1;
      setStreak(newStreak);
      if (newStreak > bestStreak.current) bestStreak.current = newStreak;
    } else {
      setStreak(0);
    }
    setResult(correct ? 'correct' : 'wrong');
  };

  const goToTask = useCallback((idx) => {
    if (idx < 0 || idx >= tasks.length) return;
    const t = tasks[idx];
    const nextCount = getAnswerCount(t);
    setCurrentIdx(idx);
    setUserAnswers(Array(nextCount).fill(''));
    setHintLevel(0);
    setShowSolution(false);
    setHintUsed(false);
    // Restore result from saved progress
    const done = lessonProgress?.tasks?.[t.id];
    if (done === true) setResult('correct');
    else if (done) setResult('wrong');
    else setResult(null);
  }, [tasks, lessonProgress]);

  const handleNext = () => {
    if (currentIdx + 1 >= tasks.length) {
      onAllDone();
    } else {
      goToTask(currentIdx + 1);
    }
  };

  const handlePrev = () => {
    if (currentIdx > 0) goToTask(currentIdx - 1);
  };

  const handleShowHint = () => {
    setHintLevel((prev) => Math.min(prev + 1, totalHints));
    setHintUsed(true);
  };

  const pointsLabel = task.points >= 5
    ? <>{task.points} {pluralBall(task.points)} <Star size={14} color="var(--color-reward)" fill="var(--color-reward)" style={{ display: 'inline', verticalAlign: 'middle' }} /></>
    : `${task.points} ${pluralBall(task.points)}`;

  const displayAnswer = (() => {
    if (task.type === 'choice') {
      if (task.correct != null) return task.options?.[task.correct];
      // Literal text match first, then numeric index fallback
      const textIdx = task.options?.indexOf(task.answer) ?? -1;
      if (textIdx >= 0) return task.answer;
      const parsed = parseInt(task.answer, 10);
      if (!isNaN(parsed) && parsed >= 0 && parsed < (task.options?.length || 0)) {
        return task.options?.[parsed];
      }
      return task.answer;
    }
    return Array.isArray(task.answer) ? task.answer.join(', ') : task.answer;
  })();

  return (
    <div className="max-w-xl mx-auto">
      {/* Progress dots */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-sm" style={{ color: 'var(--color-ink-faint)' }}>
            Задача {currentIdx + 1} из {tasks.length}
          </span>
          {levelInfo && (
            <span
              className="text-xs font-medium px-2 py-0.5 rounded-full"
              style={{ background: levelInfo.bg, color: levelInfo.color }}
            >
              {levelInfo.label}
            </span>
          )}
          {streak >= 2 && (
            <span
              className="flex items-center gap-0.5 text-sm font-bold animate-bounce-in"
              style={{ color: streak >= 4 ? 'var(--color-cta-hover)' : streak >= 3 ? 'var(--color-cta)' : 'var(--color-cta-light)' }}
            >
              <Flame size={14} fill="currentColor" />×{streak}
            </span>
          )}
        </div>
        <span className="text-sm font-semibold" style={{ color: 'var(--color-cta)' }}>
          {pointsLabel}
        </span>
      </div>
      <div className="flex gap-1.5 mb-6">
        {tasks.map((t, i) => {
          const done = lessonProgress?.tasks?.[t.id];
          let bg = 'var(--color-border)';
          if (done === true) bg = 'var(--color-success)';
          else if (done) bg = 'var(--color-error)';
          else if (i === currentIdx) bg = 'var(--color-cta-light)';
          return (
            <button
              key={i}
              onClick={() => goToTask(i)}
              className="h-1.5 flex-1 rounded-full transition-all duration-300"
              style={{ background: bg, cursor: 'pointer' }}
            />
          );
        })}
      </div>

      {/* Task text */}
      <div className="card p-6 mb-6">
        <div className="prose prose-slate max-w-none" style={{ color: 'var(--color-ink)' }}>
          <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
            {task.text}
          </ReactMarkdown>
        </div>
      </div>

      {/* Hints (multi-level) */}
      {totalHints > 0 && !result && (
        <div className="mb-4 space-y-2">
          {allHints.slice(0, hintLevel).map((h, i) => (
            <div
              key={i}
              className="card p-4 text-sm flex items-start gap-2 animate-bounce-in"
              style={{ background: 'var(--color-cta-bg)', color: 'var(--color-cta-text)' }}
            >
              <Lightbulb size={14} color="var(--color-reward)" className="mt-0.5 shrink-0" />
              <div className="prose prose-sm max-w-none [&>p]:m-0" style={{ color: 'inherit' }}>
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                  {h}
                </ReactMarkdown>
              </div>
            </div>
          ))}
          {hintLevel < totalHints && (
            <button
              onClick={handleShowHint}
              className="text-sm flex items-center gap-1 transition-colors duration-200"
              style={{ color: 'var(--color-cta)' }}
            >
              <Lightbulb size={14} color="var(--color-reward)" />
              {hintLevel === 0 ? 'Показать подсказку' : 'Ещё подсказка'}
              {' '}
              <span style={{ color: 'var(--color-ink-faint)' }}>
                {totalHints > 1 && `(${hintLevel + 1}/${totalHints})`}
                {!hintUsed && ' баллы ×0.75'}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Input / proof */}
      {!result && !taskDone && (
        <>
          {task.type === 'proof' ? (
            <div className="space-y-3">
              <p className="text-sm" style={{ color: 'var(--color-ink-muted)' }}>
                Это задача на доказательство. Реши её на бумаге, затем проверь себя.
              </p>
              <button onClick={handleCheck} className="w-full btn-primary">
                Показать решение для проверки
              </button>
            </div>
          ) : task.type === 'choice' ? (
            <div className="space-y-2">
              {task.options.map((opt, i) => (
                <button
                  key={i}
                  onClick={() => setUserAnswers([String(i)])}
                  className="w-full text-left px-4 py-3.5 rounded-xl transition-all duration-200"
                  style={{
                    background: userAnswers[0] === String(i) ? 'var(--color-cta-bg)' : 'var(--color-surface)',
                    border: `2px solid ${userAnswers[0] === String(i) ? 'var(--color-cta-light)' : 'var(--color-border)'}`,
                    color: 'var(--color-ink)',
                    boxShadow: userAnswers[0] === String(i) ? '0 0 0 2px rgba(249,115,22,0.15)' : 'none',
                  }}
                >
                  {opt}
                </button>
              ))}
              <button
                onClick={handleCheck}
                disabled={userAnswers[0] === ''}
                className="w-full mt-3 btn-primary disabled:opacity-40"
              >
                Проверить
              </button>
            </div>
          ) : isMulti ? (
            <div className="space-y-3">
              {userAnswers.map((val, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span
                    className="text-sm font-medium flex-shrink-0 text-right"
                    style={{ color: 'var(--color-ink-muted)', minWidth: '4rem' }}
                  >
                    {labels[i]}
                  </span>
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => updateAnswer(i, e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && allFilled && handleCheck()}
                    placeholder="..."
                    className="flex-1 px-4 py-3 rounded-xl text-lg focus:outline-none transition-all duration-200"
                    style={inputStyle}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                  />
                </div>
              ))}
              {hint && (
                <p className="text-xs mt-1" style={{ color: 'var(--color-ink-faint)' }}>
                  {hint}
                </p>
              )}
              <button
                onClick={handleCheck}
                disabled={!allFilled}
                className="w-full btn-primary disabled:opacity-40"
              >
                Проверить
              </button>
            </div>
          ) : (
            <div>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={userAnswers[0]}
                  onChange={(e) => updateAnswer(0, e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && allFilled && handleCheck()}
                  placeholder="Твой ответ..."
                  className="flex-1 px-4 py-3.5 rounded-xl text-lg focus:outline-none transition-all duration-200"
                  style={inputStyle}
                  onFocus={handleFocus}
                  onBlur={handleBlur}
                />
                <button
                  onClick={handleCheck}
                  disabled={!allFilled}
                  className="btn-primary disabled:opacity-40"
                >
                  Проверить
                </button>
              </div>
              {hint && (
                <p className="text-xs mt-1.5" style={{ color: 'var(--color-ink-faint)' }}>
                  {hint}
                </p>
              )}
            </div>
          )}
        </>
      )}

      {/* Proof self-check */}
      {showSolution && !result && task.type === 'proof' && (
        <div className="mt-4">
          <div className="card p-4 mb-4 prose prose-slate prose-sm max-w-none" style={{ background: 'var(--color-canvas)' }}>
            <p className="font-semibold mb-2" style={{ color: 'var(--color-ink)' }}>Решение:</p>
            <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
              {task.solution}
            </ReactMarkdown>
          </div>
          <p className="text-sm mb-3" style={{ color: 'var(--color-ink-muted)' }}>
            Совпадает ли твоё решение?
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => handleProofSelfCheck(true)}
              className="flex-1 px-4 py-3 rounded-xl font-medium transition-all duration-200"
              style={{ background: 'var(--color-success-bg)', color: 'var(--color-success-text)' }}
            >
              Да, верно <Check size={14} strokeWidth={3} className="inline" />
            </button>
            <button
              onClick={() => handleProofSelfCheck(false)}
              className="flex-1 px-4 py-3 rounded-xl font-medium transition-all duration-200"
              style={{ background: 'var(--color-error-bg)', color: 'var(--color-error-text)' }}
            >
              Нет, ошиблась <X size={14} strokeWidth={3} className="inline" />
            </button>
          </div>
        </div>
      )}

      {/* Result feedback */}
      {result === 'correct' && (
        <div className="mt-4 card p-4 animate-bounce-in" style={{ background: 'var(--color-success-bg)' }}>
          <p className="font-bold text-lg" style={{ color: 'var(--color-success-text)' }}><Check size={16} strokeWidth={3} className="inline" /> Правильно!</p>
          {hintUsed && (
            <p className="text-sm mt-1" style={{ color: 'var(--color-success-text-light)' }}>
              Начислено {Math.max(1, Math.floor(task.points * hintPenalty))} {pluralBall(Math.max(1, Math.floor(task.points * hintPenalty)))} (с подсказкой)
            </p>
          )}
        </div>
      )}
      {result === 'wrong' && (
        <div className="mt-4">
          <div className="card p-4 mb-3 animate-shake" style={{ background: 'var(--color-error-bg)' }}>
            <p className="font-bold" style={{ color: 'var(--color-error-text)' }}><X size={16} strokeWidth={3} className="inline" /> Неверно</p>
            {displayAnswer && task.type !== 'proof' && (
              <p className="text-sm mt-1" style={{ color: 'var(--color-error-text-light)' }}>
                Правильный ответ: <span className="font-mono font-bold">{displayAnswer}</span>
              </p>
            )}
          </div>
          {task.mistakes && (
            <div className="card p-4 mb-3 flex items-start gap-2" style={{ background: 'var(--color-reward-bg)', border: '1px solid var(--color-reward-border)' }}>
              <AlertTriangle size={16} color="var(--color-reward)" className="mt-0.5 shrink-0" />
              <div className="text-sm" style={{ color: 'var(--color-reward-text)' }}>
                <p className="font-semibold mb-1">Типичная ошибка</p>
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                  {task.mistakes}
                </ReactMarkdown>
              </div>
            </div>
          )}
          {task.solution && (
            <details className="card overflow-hidden" open>
              <summary
                className="px-4 py-3 cursor-pointer text-sm font-medium transition-colors duration-200"
                style={{ color: 'var(--color-ink-muted)' }}
              >
                Решение
              </summary>
              <div className="px-4 pb-4 prose prose-slate prose-sm max-w-none" style={{ borderTop: '1px solid var(--color-border-light)' }}>
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                  {task.solution}
                </ReactMarkdown>
              </div>
            </details>
          )}
        </div>
      )}

      {/* Navigation */}
      <div className="mt-6 flex items-center justify-between">
        <button
          onClick={handlePrev}
          disabled={currentIdx === 0}
          className="flex items-center gap-1 text-sm font-medium transition-colors duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
          style={{ color: 'var(--color-ink-faint)' }}
        >
          <ChevronLeft size={16} /> Назад
        </button>
        {(result || taskDone) && (
          <button onClick={handleNext} className="btn-primary">
            {currentIdx + 1 >= tasks.length ? 'Завершить занятие' : 'Следующая задача'}
          </button>
        )}
        {!result && !taskDone && currentIdx + 1 < tasks.length && (
          <button
            onClick={() => goToTask(currentIdx + 1)}
            className="flex items-center gap-1 text-sm font-medium transition-colors duration-200"
            style={{ color: 'var(--color-ink-faint)' }}
          >
            Пропустить <ChevronRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
