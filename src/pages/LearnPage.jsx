import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, X, Search, ChevronDown, ChevronRight, Check, Circle, Play } from 'lucide-react';
import LessonCard from '../components/LessonCard';
import ContinueCarousel from '../components/ContinueCarousel';
import { getAllLessons } from '../utils/lessonLoader';
import allWeeksData from '../data/weeks.json';

function getBlocksForGrade(grade, weeksForGrade) {
  if (grade === 4) {
    return [
      { id: 'block-4-1', title: 'Логика и рассуждения', weeks: weeksForGrade.filter((w) => w.number >= 1 && w.number <= 5) },
      { id: 'block-4-2', title: 'Арифметика и числа', weeks: weeksForGrade.filter((w) => w.number >= 6 && w.number <= 10) },
      { id: 'block-4-3', title: 'Текстовые задачи', weeks: weeksForGrade.filter((w) => w.number >= 11 && w.number <= 15) },
      { id: 'block-4-4', title: 'Геометрия', weeks: weeksForGrade.filter((w) => w.number >= 16 && w.number <= 20) },
      { id: 'block-4-5', title: 'Комбинаторика', weeks: weeksForGrade.filter((w) => w.number >= 21 && w.number <= 25) },
      { id: 'block-4-extra', title: 'Дополнительно', weeks: weeksForGrade.filter((w) => w.number > 100) },
    ].filter((b) => b.weeks.length > 0);
  }
  return [
    { id: 'block-1', title: 'Блок 1: Основы олимпиадной математики', weeks: weeksForGrade.filter((w) => w.number <= 11) },
    { id: 'block-2', title: 'Блок 2: Продвинутые темы', weeks: weeksForGrade.filter((w) => w.number >= 12 && w.number <= 19) },
    { id: 'block-3', title: 'Блок 3: Геометрия и алгебра', weeks: weeksForGrade.filter((w) => w.number >= 20) },
  ];
}

function AnimatedCollapse({ open, children }) {
  const ref = useRef(null);
  const [height, setHeight] = useState(open ? 'auto' : 0);
  const [overflow, setOverflow] = useState(open ? 'visible' : 'hidden');
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const el = ref.current;
    if (!el) return;

    if (open) {
      setOverflow('hidden');
      setHeight(el.scrollHeight);
      const onEnd = () => {
        setHeight('auto');
        setOverflow('visible');
        el.removeEventListener('transitionend', onEnd);
      };
      el.addEventListener('transitionend', onEnd);
    } else {
      setHeight(el.scrollHeight);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setHeight(0));
      });
      setOverflow('hidden');
    }
  }, [open]);

  return (
    <div
      ref={ref}
      style={{
        height,
        overflow,
        transition: 'height 0.25s ease',
      }}
    >
      {children}
    </div>
  );
}

export default function LearnPage({ progress }) {
  const [search, setSearch] = useState('');
  const [tocOpen, setTocOpen] = useState(false);
  const currentWeekRef = useRef(null);
  const grade = progress.grade || 6;
  const allLessons = getAllLessons(grade);
  const weeksData = allWeeksData.filter((w) => (w.grade || 6) === grade);
  const blocks = getBlocksForGrade(grade, weeksData);
  const allDone = allLessons.every((l) => progress.lessons[l.id]?.completed);
  const lessonMap = {};
  allLessons.forEach((l) => { lessonMap[l.id] = l; });

  // Find next incomplete lesson
  const nextLesson = (() => {
    for (const week of weeksData) {
      for (const id of week.lessons) {
        if (lessonMap[id] && !progress.lessons[id]?.completed) return lessonMap[id];
      }
    }
    return null;
  })();

  // Find current week and block
  const currentWeekNum = (() => {
    for (const week of weeksData) {
      const hasIncomplete = week.lessons.some((id) => lessonMap[id] && !progress.lessons[id]?.completed);
      if (hasIncomplete) return week.number;
    }
    return null;
  })();

  const currentBlockId = currentWeekNum
    ? blocks.find((b) => b.weeks.some((w) => w.number === currentWeekNum))?.id || null
    : null;

  // Accordion: only one block open at a time
  const [openBlock, setOpenBlock] = useState(() => currentBlockId || blocks[0].id);

  function toggleBlock(blockId) {
    setOpenBlock((prev) => prev === blockId ? null : blockId);
  }

  // Auto-scroll to current week on mount
  useEffect(() => {
    if (currentWeekRef.current) {
      setTimeout(() => {
        currentWeekRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }, []);

  // Week completion status
  function isWeekDone(week) {
    return week.lessons.every((id) => !lessonMap[id] || progress.lessons[id]?.completed);
  }

  function isWeekStarted(week) {
    return week.lessons.some((id) => lessonMap[id] && progress.lessons[id]);
  }

  // Total progress
  const doneWeeks = weeksData.filter((w) => isWeekDone(w)).length;
  const totalWeeks = weeksData.length;

  function handleTocClick(weekNum) {
    // Ensure the correct block is open
    const targetBlock = blocks.find((b) => b.weeks.some((w) => w.number === weekNum));
    if (targetBlock) setOpenBlock(targetBlock.id);
    setTocOpen(false);
    // Wait for DOM to reflow after TOC closes, then scroll
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const el = document.getElementById(`week-${weekNum}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  return (
    <div>
      <Link
        to="/"
        className="text-sm mb-4 inline-block transition-colors duration-200"
        style={{ color: 'var(--color-ink-faint)' }}
      >
        ← Главная
      </Link>

      <h1 className="text-xl font-bold mb-5" style={{ color: 'var(--color-ink)' }}>
        Занятия
      </h1>

      {allDone && (
        <div
          className="card p-6 mb-5 text-center"
          style={{ background: 'var(--color-success-bg)' }}
        >
          <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-2" style={{ background: 'var(--color-success-bg-strong)' }}>
            <GraduationCap size={24} color="var(--color-success-text)" />
          </div>
          <h3 className="font-bold text-lg" style={{ color: 'var(--color-success-text)' }}>
            Все занятия пройдены!
          </h3>
        </div>
      )}

      {/* Search */}
      <div className="relative mb-5">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Найти занятие..."
          className="search-input w-full px-4 py-3 pl-10 rounded-xl text-sm focus:outline-none"
          style={{
            background: 'var(--color-surface)',
            border: 'none',
            color: 'var(--color-ink)',
            boxShadow: 'var(--shadow-card)',
          }}
        />
        <Search
          className="absolute left-3.5 top-1/2 -translate-y-1/2"
          size={16}
          color="var(--color-ink-faint)"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm"
            style={{ color: 'var(--color-ink-faint)' }}
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Continue carousel */}
      {!search.trim() && !allDone && (
        <ContinueCarousel lessons={allLessons} progress={progress} />
      )}

      {/* Table of contents */}
      {!search.trim() && (
        <div className="card mb-5 overflow-hidden">
          <button
            onClick={() => setTocOpen(!tocOpen)}
            className="w-full px-4 py-3 flex items-center justify-between text-sm font-medium"
            style={{ color: 'var(--color-ink)' }}
          >
            <div className="flex items-center gap-3">
              <span>Оглавление</span>
              <span className="text-xs font-normal" style={{ color: 'var(--color-ink-faint)' }}>
                {doneWeeks} из {totalWeeks}
              </span>
            </div>
            <ChevronDown
              size={16}
              color="var(--color-ink-faint)"
              className="transition-transform duration-200"
              style={{ transform: tocOpen ? 'rotate(180deg)' : 'none' }}
            />
          </button>
          {tocOpen && (
            <div className="px-4 pb-3 space-y-1">
              {blocks.map((block) => {
                const isBlockOpen = openBlock === block.id;
                const blockDone = block.weeks.every((w) => isWeekDone(w));
                const blockDoneCount = block.weeks.filter((w) => isWeekDone(w)).length;
                return (
                  <div key={block.id}>
                    <button
                      onClick={() => toggleBlock(block.id)}
                      className="w-full text-left px-2 py-2 rounded-lg text-sm font-semibold flex items-center justify-between"
                      style={{ color: blockDone ? 'var(--color-success)' : 'var(--color-ink)' }}
                    >
                      <div className="flex items-center gap-2">
                        <ChevronRight
                          size={14}
                          className="transition-transform duration-200 flex-shrink-0"
                          style={{ transform: isBlockOpen ? 'rotate(90deg)' : 'none' }}
                          color="var(--color-ink-faint)"
                        />
                        <span>{block.title}</span>
                      </div>
                      <span className="text-xs font-normal" style={{ color: 'var(--color-ink-faint)' }}>
                        {blockDoneCount}/{block.weeks.length}
                      </span>
                    </button>
                    <AnimatedCollapse open={isBlockOpen}>
                      <div className="ml-5 mt-0.5 mb-1 space-y-0.5" style={{ borderLeft: '2px solid var(--color-border)', paddingLeft: '12px' }}>
                        {block.weeks.map((week) => {
                          const weekDone = isWeekDone(week);
                          const isCurrent = week.number === currentWeekNum;
                          const weekStarted = isWeekStarted(week);
                          return (
                            <button
                              key={week.number}
                              onClick={() => handleTocClick(week.number)}
                              className="w-full text-left px-2.5 py-1.5 rounded-lg text-sm flex items-center gap-2.5 transition-colors duration-150"
                              style={{
                                background: isCurrent ? 'var(--color-cta-bg)' : 'transparent',
                                borderLeft: isCurrent ? '3px solid var(--color-cta)' : '3px solid transparent',
                                marginLeft: '-14px',
                                paddingLeft: '11px',
                              }}
                            >
                              {weekDone ? (
                                <span className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'var(--color-success-bg-strong)' }}>
                                  <Check size={11} strokeWidth={3} color="var(--color-success)" />
                                </span>
                              ) : isCurrent ? (
                                <span className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'var(--color-cta-bg)' }}>
                                  <Circle size={8} fill="var(--color-cta)" color="var(--color-cta)" />
                                </span>
                              ) : weekStarted ? (
                                <span className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'var(--color-border-light)' }}>
                                  <Circle size={8} fill="var(--color-ink-faint)" color="var(--color-ink-faint)" />
                                </span>
                              ) : (
                                <span className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'var(--color-canvas)' }}>
                                  <Circle size={6} color="var(--color-border)" />
                                </span>
                              )}
                              <span
                                className={isCurrent ? 'font-medium' : ''}
                                style={{
                                  color: weekDone ? 'var(--color-success)' : isCurrent ? 'var(--color-cta-text)' : weekStarted ? 'var(--color-ink)' : 'var(--color-ink-muted)',
                                }}
                              >
                                {week.title}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </AnimatedCollapse>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Search results or grouped lessons */}
      {search.trim() ? (
        <div className="space-y-3 mb-8">
          {allLessons
            .filter((l) => l.title.toLowerCase().includes(search.trim().toLowerCase()))
            .map((lesson) => (
              <LessonCard key={lesson.id} lesson={lesson} lessonProgress={progress.lessons[lesson.id]} />
            ))}
          {allLessons.filter((l) => l.title.toLowerCase().includes(search.trim().toLowerCase())).length === 0 && (
            <div className="text-center py-12">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3" style={{ background: 'var(--color-border-light)' }}>
                <Search size={24} color="var(--color-ink-faint)" />
              </div>
              <p className="font-semibold mb-1" style={{ color: 'var(--color-ink)' }}>
                Ничего не найдено
              </p>
              <p className="text-sm" style={{ color: 'var(--color-ink-muted)' }}>
                Попробуй другое название
              </p>
            </div>
          )}
        </div>
      ) : (
        blocks.map((block) => {
          const blockLessons = block.weeks.flatMap((w) => w.lessons);
          if (blockLessons.every((id) => !lessonMap[id])) return null;

          // Block-level points
          const blockMaxPts = blockLessons.reduce((s, id) => s + (lessonMap[id]?.maxPoints || 0), 0);
          const blockEarnedPts = blockLessons.reduce((s, id) => {
            const l = lessonMap[id];
            const lp = progress.lessons[id];
            if (!l || !lp) return s;
            const theoryPts = lp.theoryRead ? 2 : 0;
            const quizPts = lp.quizPoints || 0;
            const tasks = l.tasks || [];
            const taskPts = Object.entries(lp.tasks || {}).reduce((ts, [tid, val]) => {
              if (val !== true) return ts;
              const t = tasks.find((x) => x.id === tid);
              return ts + (t ? t.points : 0);
            }, 0);
            const allTasksDone = tasks.length > 0 && tasks.every((t) => lp.tasks?.[t.id] === true);
            const bonusPts = lp.completed && allTasksDone ? 3 : 0;
            return s + theoryPts + quizPts + taskPts + bonusPts;
          }, 0);

          return (
            <div key={block.id} className="mb-10">
              <div className="mb-5 pb-3" style={{ borderBottom: '1px solid var(--color-border)' }}>
                <h2 className="text-lg font-bold m-0" style={{ color: 'var(--color-ink)' }}>
                  {block.title}
                </h2>
                {blockMaxPts > 0 && blockEarnedPts > 0 && (
                  <div className="mt-2">
                    <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--color-border-light)' }}>
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.round((blockEarnedPts / blockMaxPts) * 100)}%`, background: 'var(--color-cta)' }}
                      />
                    </div>
                  </div>
                )}
              </div>
              {block.weeks.map((week, weekIdx) => {
                const weekLessons = week.lessons.map((id) => lessonMap[id]).filter(Boolean);
                if (weekLessons.length === 0) return null;
                const isCurrent = week.number === currentWeekNum;
                const weekDisplayNum = block.weeks.slice(0, weekIdx).filter((w) => w.lessons.some((id) => lessonMap[id])).length + 1;

                return (
                  <div
                    key={week.number}
                    id={`week-${week.number}`}
                    ref={isCurrent ? currentWeekRef : null}
                    className="mb-6"
                  >
                    <h3
                      className="text-base font-semibold mb-3"
                      style={{ color: 'var(--color-ink)' }}
                    >
                      {weekDisplayNum}. {week.title}
                    </h3>
                    <div className="space-y-3">
                      {weekLessons.map((lesson, lessonIdx) => (
                        <LessonCard
                          key={lesson.id}
                          lesson={lesson}
                          lessonProgress={progress.lessons[lesson.id]}
                          displayNumber={weekLessons.length > 1 ? lessonIdx + 1 : null}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })
      )}
    </div>
  );
}
