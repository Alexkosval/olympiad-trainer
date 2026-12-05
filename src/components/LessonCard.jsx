import { Link } from 'react-router-dom';
import { Check, BookOpen } from 'lucide-react';
import { pluralBall } from '../utils/plural';

function calcPoints(lesson, lp) {
  if (!lp) return 0;
  const theoryPts = lp.theoryRead ? 2 : 0;
  const quizPts = lp.quizPoints || 0;
  const tasks = lesson.tasks || [];
  const taskPts = Object.entries(lp.tasks || {}).reduce((s, [tid, val]) => {
    if (val !== true) return s;
    const t = tasks.find((x) => x.id === tid);
    return s + (t ? t.points : 0);
  }, 0);
  const allTasksDone = tasks.length > 0 && tasks.every((t) => lp.tasks?.[t.id] === true);
  const bonusPts = lp.completed && allTasksDone ? 3 : 0;
  return theoryPts + quizPts + taskPts + bonusPts;
}

function getStatus(lesson, lp) {
  if (!lp) return 'not_started';
  if (lp.completed) return 'completed';
  return 'in_progress';
}

export default function LessonCard({ lesson, lessonProgress, displayNumber }) {
  const status = getStatus(lesson, lessonProgress);
  const points = calcPoints(lesson, lessonProgress);
  const taskCount = lesson.tasks?.length || 0;
  const solvedCount = lessonProgress?.tasks
    ? Object.values(lessonProgress.tasks).filter((v) => v === true).length
    : 0;

  let subtitle;
  let subtitleColor = 'var(--color-ink-faint)';

  if (status === 'not_started') {
    subtitle = `${taskCount} задач`;
  } else if (status === 'in_progress') {
    subtitle = `${solvedCount}/${taskCount} задач`;
    subtitleColor = 'var(--color-ink-muted)';
  } else {
    const pct = lesson.maxPoints > 0 ? points / lesson.maxPoints : 0;
    subtitleColor = pct >= 0.8 ? 'var(--color-success)' : pct >= 0.5 ? 'var(--color-cta)' : 'var(--color-ink-faint)';
    subtitle = `${points}/${lesson.maxPoints} ${pluralBall(lesson.maxPoints)}`;
  }

  return (
    <Link
      to={`/lesson/${lesson.id}`}
      className="block card card-hover p-4 no-underline group"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
            style={
              status === 'completed'
                ? { background: 'var(--color-success-bg)', color: 'var(--color-success)' }
                : { background: 'var(--color-border-light)', color: 'var(--color-ink-faint)' }
            }
          >
            {status === 'completed' ? <Check size={15} strokeWidth={2.5} /> : displayNumber ? displayNumber : <BookOpen size={14} />}
          </span>
          <div className="min-w-0">
            <h3
              className="font-medium text-sm"
              style={{ color: 'var(--color-ink)' }}
            >
              {lesson.title}
            </h3>
            <p className="text-xs" style={{ color: subtitleColor }}>
              {subtitle}
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}
