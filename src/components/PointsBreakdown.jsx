import { useState } from 'react';
import { Check, ChevronDown, Circle, Star } from 'lucide-react';
import { pluralBall } from '../utils/plural';

export default function PointsBreakdown({ lesson, lessonProgress }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const lp = lessonProgress || {};

  const theoryDone = lp.theoryRead === true;
  const theoryPts = theoryDone ? 2 : 0;

  const quizDone = lp.quizScore !== null && lp.quizScore !== undefined;
  const quizPts = lp.quizPoints || 0;
  const quizTotal = lp.quizTotal || (lesson.quiz?.length) || 0;

  const tasks = lesson.tasks || [];
  const taskPointsMax = tasks.reduce((s, t) => s + t.points, 0);
  const taskPointsEarned = Object.entries(lp.tasks || {}).reduce((s, [tid, val]) => {
    if (val !== true) return s;
    const t = tasks.find((x) => x.id === tid);
    return s + (t ? t.points : 0);
  }, 0);
  const tasksSolved = Object.values(lp.tasks || {}).filter((v) => v === true).length;
  const tasksAttempted = Object.keys(lp.tasks || {}).length;
  const allTasksDone = tasksAttempted === tasks.length && tasks.length > 0;
  const allTasksCorrect = tasks.length > 0 && tasksSolved === tasks.length;

  const bonusPts = lp.completed && allTasksCorrect ? 3 : 0;

  const totalMax = 2 + 3 + taskPointsMax + 3;
  const totalEarned = theoryPts + quizPts + taskPointsEarned + bonusPts;

  // Progress = completion of stages (theory, quiz, tasks). Review is not a stage.
  const progressPct = lp.completed
    ? 100
    : Math.round(((theoryDone ? 1 : 0) + (quizDone ? 1 : 0) + (allTasksDone ? 1 : 0)) / 3 * 100);

  return (
    <div className="card mb-6 overflow-hidden">
      <div className="px-4 py-3.5">
        {/* Stage indicators + points */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1" style={{ color: theoryDone ? 'var(--color-success)' : 'var(--color-ink-faint)' }}>
              {theoryDone ? <Check size={12} strokeWidth={3} /> : <Circle size={10} />}
              Теория
            </span>
            <span className="flex items-center gap-1" style={{ color: quizDone ? 'var(--color-success)' : 'var(--color-ink-faint)' }}>
              {quizDone ? <Check size={12} strokeWidth={3} /> : <Circle size={10} />}
              Тест{quizDone ? ` ${lp.quizScore}/${quizTotal}` : ''}
            </span>
            <span className="flex items-center gap-1" style={{ color: allTasksDone ? 'var(--color-success)' : tasksAttempted > 0 ? 'var(--color-purple)' : 'var(--color-ink-faint)' }}>
              {allTasksDone ? <Check size={12} strokeWidth={3} /> : <Circle size={10} />}
              Задачи{tasksAttempted > 0 ? ` ${tasksSolved}/${tasks.length}` : ''}
            </span>
          </div>
        </div>

        {/* Progress bar — stage completion */}
        <div className="flex items-center gap-2.5 mb-2">
          <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--color-border-light)' }}>
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${progressPct}%`, background: progressPct === 100 ? 'var(--color-success)' : 'var(--color-cta)' }}
            />
          </div>
          <span className="text-xs font-medium flex-shrink-0" style={{ color: progressPct === 100 ? 'var(--color-success)' : 'var(--color-ink-faint)' }}>
            {progressPct}%
          </span>
        </div>

        {/* Points + expand */}
        <button
          onClick={() => setDetailsOpen(!detailsOpen)}
          className="w-full flex items-center justify-between"
        >
          <span className="text-sm" style={{ color: 'var(--color-ink-muted)' }}>
            {totalEarned}/{totalMax} {pluralBall(totalMax)}
          </span>
          <ChevronDown
            size={14}
            color="var(--color-ink-faint)"
            className="transition-transform duration-200"
            style={{ transform: detailsOpen ? 'rotate(180deg)' : 'none' }}
          />
        </button>
      </div>

      {/* Expandable details */}
      {detailsOpen && (
        <div className="px-4 pb-4 pt-2 space-y-2.5" style={{ borderTop: '1px solid var(--color-border-light)' }}>
          <div className="flex items-center justify-between text-sm">
            <span style={{ color: 'var(--color-ink-muted)' }}>Теория</span>
            <span className="font-semibold" style={{ color: theoryDone ? 'var(--color-success)' : 'var(--color-ink-faint)' }}>{theoryPts}/2</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span style={{ color: 'var(--color-ink-muted)' }}>Тест</span>
            <span className="font-semibold" style={{ color: quizDone ? 'var(--color-success)' : 'var(--color-ink-faint)' }}>{quizPts}/3</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span style={{ color: 'var(--color-ink-muted)' }}>Задачи</span>
            <span className="font-semibold" style={{ color: taskPointsEarned > 0 ? 'var(--color-success)' : 'var(--color-ink-faint)' }}>{taskPointsEarned}/{taskPointsMax}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-1.5">
              <Star size={12} color={bonusPts > 0 ? 'var(--color-cta)' : 'var(--color-ink-faint)'} fill={bonusPts > 0 ? 'var(--color-cta)' : 'none'} />
              <span style={{ color: 'var(--color-ink-muted)' }}>Бонус «Без ошибок»</span>
            </div>
            <span className="font-semibold" style={{ color: bonusPts > 0 ? 'var(--color-cta)' : 'var(--color-ink-faint)' }}>{bonusPts}/3</span>
          </div>
        </div>
      )}
    </div>
  );
}
