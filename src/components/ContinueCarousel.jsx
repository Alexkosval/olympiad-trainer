import { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Play, ChevronLeft, ChevronRight } from 'lucide-react';

function getProgressPercent(lesson, lp) {
  if (!lp) return 0;
  if (lp.completed) return 100;
  const tasks = lesson.tasks || [];
  let done = 0;
  if (lp.theoryRead) done++;
  if (lp.quizScore != null) done++;
  const tasksAttempted = Object.keys(lp.tasks || {}).length;
  if (tasks.length > 0 && tasksAttempted === tasks.length) done++;
  return Math.round((done / 3) * 100);
}

function getProgressLabel(lesson, lp) {
  if (!lp) return '';
  const tasks = lesson.tasks || [];
  const solved = Object.values(lp.tasks || {}).filter((v) => v === true).length;
  if (solved > 0) return `${solved}/${tasks.length} задач`;
  if (lp.quizScore != null) return 'тест пройден';
  if (lp.theoryRead) return 'теория прочитана';
  return '';
}

export default function ContinueCarousel({ lessons, progress }) {
  const scrollRef = useRef(null);
  const [activeIdx, setActiveIdx] = useState(0);

  // Build list of in-progress lessons sorted by priority
  const inProgress = lessons
    .filter((l) => {
      const lp = progress.lessons[l.id];
      return lp && !lp.completed;
    })
    .map((l) => ({
      lesson: l,
      lp: progress.lessons[l.id],
      pct: getProgressPercent(l, progress.lessons[l.id]),
    }))
    .sort((a, b) => b.pct - a.pct || a.lesson.id - b.lesson.id);

  // If no in-progress, find next not-started lesson
  const nextLesson = inProgress.length === 0
    ? lessons.find((l) => !progress.lessons[l.id]?.completed) || null
    : null;

  const cards = inProgress.length > 0
    ? inProgress
    : nextLesson
      ? [{ lesson: nextLesson, lp: null, pct: 0 }]
      : [];

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handleScroll = () => {
      const cardWidth = el.firstChild?.offsetWidth || 1;
      const idx = Math.round(el.scrollLeft / cardWidth);
      setActiveIdx(Math.min(idx, cards.length - 1));
    };
    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => el.removeEventListener('scroll', handleScroll);
  }, [cards.length]);

  if (cards.length === 0) return null;

  const scrollTo = (idx) => {
    const el = scrollRef.current;
    if (!el || !el.children[idx]) return;
    el.children[idx].scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
  };

  const single = cards.length === 1;

  return (
    <div className="mb-5">
      <div className="relative">
        {/* Scroll container */}
        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto no-scrollbar"
          style={{
            scrollSnapType: 'x mandatory',
            paddingRight: single ? 0 : '20%',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {cards.map(({ lesson, lp, pct }, i) => (
            <Link
              key={lesson.id}
              to={`/lesson/${lesson.id}`}
              className="flex-shrink-0 card card-hover p-4 flex items-center gap-3 no-underline"
              style={{
                scrollSnapAlign: 'start',
                width: single ? '100%' : '85%',
                minWidth: single ? '100%' : '85%',
                background: i === 0 && inProgress.length > 0
                  ? 'var(--color-cta-bg)'
                  : i === 0
                    ? 'var(--color-cta-bg)'
                    : 'var(--color-surface)',
                border: i === 0
                  ? '1px solid var(--color-cta-light)'
                  : '1px solid var(--color-border)',
              }}
            >
              <span
                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 relative"
                style={{ background: i === 0 ? 'var(--color-cta)' : 'var(--color-brand-bg)', color: i === 0 ? 'white' : 'var(--color-brand)' }}
              >
                <Play size={18} fill="currentColor" />
              </span>
              <div className="min-w-0 flex-1">
                <span className="text-xs font-medium" style={{ color: 'var(--color-cta-text)' }}>
                  {lp ? 'Продолжить' : 'Начать'}
                </span>
                <p className="text-sm font-semibold truncate m-0" style={{ color: 'var(--color-ink)' }}>
                  {lesson.title}
                </p>
                {lp && (
                  <div className="flex items-center gap-2 mt-1.5">
                    <div
                      className="flex-1 h-1.5 rounded-full overflow-hidden"
                      style={{ background: 'var(--color-border-light)', maxWidth: 80 }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, background: 'var(--color-cta)' }}
                      />
                    </div>
                    <span className="text-xs" style={{ color: 'var(--color-ink-faint)' }}>
                      {getProgressLabel(lesson, lp)}
                    </span>
                  </div>
                )}
              </div>
              <ChevronRight size={18} color={i === 0 ? 'var(--color-cta)' : 'var(--color-ink-faint)'} className="flex-shrink-0" />
            </Link>
          ))}
        </div>

        {/* Desktop arrows */}
        {!single && (
          <>
            {activeIdx > 0 && (
              <button
                onClick={() => scrollTo(activeIdx - 1)}
                className="hidden sm:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full items-center justify-center"
                style={{ background: 'var(--color-surface)', boxShadow: 'var(--shadow-card)', border: '1px solid var(--color-border)' }}
              >
                <ChevronLeft size={16} color="var(--color-ink-muted)" />
              </button>
            )}
            {activeIdx < cards.length - 1 && (
              <button
                onClick={() => scrollTo(activeIdx + 1)}
                className="hidden sm:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-8 h-8 rounded-full items-center justify-center"
                style={{ background: 'var(--color-surface)', boxShadow: 'var(--shadow-card)', border: '1px solid var(--color-border)' }}
              >
                <ChevronRight size={16} color="var(--color-ink-muted)" />
              </button>
            )}
          </>
        )}
      </div>

      {/* Dots */}
      {!single && (
        <div className="flex justify-center gap-1.5 mt-2.5">
          {cards.map((_, i) => (
            <button
              key={i}
              onClick={() => scrollTo(i)}
              className="w-1.5 h-1.5 rounded-full transition-all duration-200"
              style={{
                background: i === activeIdx ? 'var(--color-cta)' : 'var(--color-border)',
                transform: i === activeIdx ? 'scale(1.3)' : 'scale(1)',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
