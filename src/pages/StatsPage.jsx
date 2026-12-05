import { Link } from 'react-router-dom';
import Badge from '../components/Badge';
import { Check, Sprout, Ruler, Swords, Puzzle, Landmark, GraduationCap } from 'lucide-react';
import { getRank, getNextRank } from '../utils/ranks';
import { pluralBall } from '../utils/plural';
import { getAllLessons } from '../utils/lessonLoader';
import { getAllOlympiads } from '../utils/olympiadLoader';
import badgesData from '../data/badges.json';
import weeksData from '../data/weeks.json';
import ranksData from '../data/ranks.json';

const RANK_ICONS = {
  'Новичок':                { Icon: Sprout,        color: '#10B981', bg: '#ECFDF5' },
  'Ученик Пифагора':       { Icon: Ruler,         color: '#3B82F6', bg: '#DBEAFE' },
  'Математический рыцарь': { Icon: Swords,        color: '#8B5CF6', bg: '#EDE9FE' },
  'Мастер логики':         { Icon: Puzzle,        color: '#F97316', bg: '#FFF1E6' },
  'Юный Архимед':          { Icon: Landmark,      color: '#CA8A04', bg: '#FEF9C3' },
  'Гений Мехмата':         { Icon: GraduationCap, color: '#EC4899', bg: '#FCE7F3' },
};

function calcLessonPoints(lesson, lp) {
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

const statCards = [
  { key: 'lessons', label: 'занятий' },
  { key: 'tasks', label: 'задач' },
  { key: 'olympiads', label: 'олимпиад' },
];

export default function StatsPage({ progress }) {
  const allLessons = getAllLessons(progress.grade || 6);
  const allOlympiads = getAllOlympiads();
  const rank = getRank(progress.totalPoints);
  const nextRank = getNextRank(progress.totalPoints);

  const completedCount = Object.values(progress.lessons).filter((l) => l.completed).length;
  const solvedTasks = Object.values(progress.lessons).reduce(
    (sum, l) => sum + Object.values(l.tasks || {}).filter((v) => v === true).length,
    0
  );
  const olympiadResults = progress.olympiads || {};
  const olympiadsDone = Object.keys(olympiadResults).length;

  const statValues = { lessons: completedCount, tasks: solvedTasks, olympiads: olympiadsDone };

  const weekStats = weeksData.map((week) => {
    const weekLessons = week.lessons.map((id) => allLessons.find((l) => l.id === id)).filter(Boolean);
    const totalWeekTasks = weekLessons.reduce((s, l) => s + (l.tasks?.length || 0), 0);
    const solvedWeekTasks = weekLessons.reduce((s, l) => {
      const lp = progress.lessons[l.id];
      return s + Object.values(lp?.tasks || {}).filter((v) => v === true).length;
    }, 0);
    const pct = totalWeekTasks > 0 ? Math.round((solvedWeekTasks / totalWeekTasks) * 100) : null;
    return { ...week, totalTasks: totalWeekTasks, solved: solvedWeekTasks, pct };
  }).filter((w) => w.pct !== null);

  const weakTopics = weekStats.filter((w) => w.pct < 50 && w.solved > 0);
  const strongTopics = weekStats.filter((w) => w.pct >= 75 && w.solved > 0);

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
        Статистика
      </h1>

      {/* Rank scale — Путь развития */}
      {(() => {
        const totalRanks = ranksData.length;
        let currentRankIdx = 0;
        for (let i = 0; i < totalRanks; i++) {
          if (progress.totalPoints >= ranksData[i].min) currentRankIdx = i;
        }
        // Progress within current segment (0–1)
        const nextThreshold = currentRankIdx < totalRanks - 1 ? ranksData[currentRankIdx + 1].min : ranksData[currentRankIdx].min;
        const currentThreshold = ranksData[currentRankIdx].min;
        const segmentProgress = nextThreshold > currentThreshold
          ? (progress.totalPoints - currentThreshold) / (nextThreshold - currentThreshold)
          : 1;
        // Even spacing: fill = (currentIdx + segmentProgress) / (totalRanks - 1)
        const fillPct = ((currentRankIdx + segmentProgress) / (totalRanks - 1)) * 100;
        const ri = RANK_ICONS[rank.name];

        const SHORT_NAMES = {
          'Математический рыцарь': 'Мат. рыцарь',
        };

        return (
          <div
            className="rounded-2xl p-5 mb-5"
            style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border-light)' }}
          >
            <div className="flex items-center justify-between mb-5">
              <p className="text-sm font-semibold" style={{ color: 'var(--color-ink)' }}>Путь развития</p>
              <span
                className="text-xs font-bold px-2.5 py-1 rounded-full"
                style={{ background: ri?.bg || 'var(--color-brand-bg)', color: ri?.color || 'var(--color-brand)' }}
              >
                {progress.totalPoints} {pluralBall(progress.totalPoints)}
              </span>
            </div>

            {/* Track with evenly spaced markers */}
            <div className="relative" style={{ padding: '0 20px' }}>
              {/* Background line */}
              <div className="h-2 rounded-full w-full" style={{ background: 'var(--color-border-light)' }} />
              {/* Filled line */}
              <div
                className="h-2 rounded-full absolute top-0 transition-all duration-700"
                style={{
                  left: 20,
                  width: `calc(${Math.min(fillPct, 100)}% - 40px)`,
                  background: ri?.color || 'var(--color-brand)',
                  minWidth: fillPct > 0 ? 8 : 0,
                }}
              />

              {/* Rank markers — evenly spaced */}
              {ranksData.map((r, i) => {
                const pos = totalRanks > 1 ? (i / (totalRanks - 1)) * 100 : 0;
                const isActive = i <= currentRankIdx;
                const isCurrent = i === currentRankIdx;
                const rIcon = RANK_ICONS[r.name];
                const shortName = SHORT_NAMES[r.name] || r.name;

                return (
                  <div
                    key={r.name}
                    className="absolute flex flex-col items-center"
                    style={{ left: `${pos}%`, top: -12, transform: 'translateX(-50%)' }}
                  >
                    {/* Icon circle */}
                    <div
                      className={`flex items-center justify-center rounded-full transition-all duration-500${isCurrent ? ' animate-rank-pop' : ''}`}
                      style={{
                        width: isCurrent ? 40 : 26,
                        height: isCurrent ? 40 : 26,
                        background: isActive ? (rIcon?.bg || 'var(--color-brand-bg)') : 'var(--color-border-light)',
                        border: isCurrent
                          ? `2.5px solid ${rIcon?.color || 'var(--color-brand)'}`
                          : isActive
                            ? `2px solid ${rIcon?.color || 'var(--color-brand)'}40`
                            : '2px dashed var(--color-ink-faint)',
                        opacity: isActive ? 1 : 0.4,
                        boxShadow: isCurrent ? `0 0 0 4px ${(rIcon?.color || 'var(--color-brand)')}18` : 'none',
                      }}
                    >
                      {rIcon ? (
                        <rIcon.Icon size={isCurrent ? 20 : 13} color={isActive ? rIcon.color : 'var(--color-ink-faint)'} />
                      ) : (
                        <span style={{ fontSize: isCurrent ? 18 : 12 }}>{r.icon}</span>
                      )}
                    </div>
                    {/* Label */}
                    <span
                      className="text-center mt-1.5 leading-snug"
                      style={{
                        fontSize: 10,
                        fontWeight: isCurrent ? 700 : 400,
                        color: isActive ? (rIcon?.color || 'var(--color-brand)') : 'var(--color-ink-faint)',
                        width: 54,
                        opacity: isActive ? 1 : 0.5,
                      }}
                    >
                      {shortName}
                    </span>
                    {/* Points threshold */}
                    <span
                      className="text-center leading-none"
                      style={{
                        fontSize: 9,
                        color: 'var(--color-ink-faint)',
                        opacity: isActive ? 0.7 : 0.35,
                        marginTop: 1,
                      }}
                    >
                      {r.min}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Spacer for labels + thresholds */}
            <div style={{ height: 68 }} />

            {/* Next rank hint */}
            {nextRank ? (
              <p className="text-xs" style={{ color: 'var(--color-ink-muted)' }}>
                Ещё <span className="font-bold" style={{ color: ri?.color || 'var(--color-brand)' }}>{nextRank.min - progress.totalPoints}</span>{' '}
                {pluralBall(nextRank.min - progress.totalPoints)} до «{nextRank.name}»
              </p>
            ) : (
              <p className="text-xs font-semibold" style={{ color: ri?.color || 'var(--color-brand)' }}>
                Максимальный ранг!
              </p>
            )}
          </div>
        );
      })()}

      {/* Summary stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {statCards.map((s) => (
          <div key={s.key} className="card p-4 text-center">
            <div
              className="text-2xl font-extrabold"
              style={{ color: 'var(--color-ink)' }}
            >
              {statValues[s.key]}
            </div>
            <div className="text-xs mt-0.5" style={{ color: 'var(--color-ink-faint)' }}>
              {s.label}
            </div>
          </div>
        ))}
      </div>

      {/* Recommendations */}
      {weakTopics.length > 0 && (
        <div className="mb-6">
          <h2 className="text-lg font-bold mb-3" style={{ color: 'var(--color-ink)' }}>
            Рекомендации
          </h2>
          <div className="space-y-2">
            {weakTopics.map((w) => (
              <div
                key={w.number}
                className="card px-4 py-3 text-sm flex items-center gap-3"
                style={{ background: 'var(--color-cta-bg)' }}
              >
                <span
                  className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                  style={{ background: 'var(--color-cta-light)' }}
                >
                  !
                </span>
                <div>
                  <span className="font-medium" style={{ color: 'var(--color-cta-text)' }}>
                    Подтяни «{w.title}»
                  </span>
                  <span className="ml-1" style={{ color: 'var(--color-cta-hover)' }}>
                    — решено {w.solved}/{w.totalTasks} ({w.pct}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Strong topics */}
      {strongTopics.length > 0 && (
        <div className="mb-6">
          <h2 className="text-lg font-bold mb-3" style={{ color: 'var(--color-ink)' }}>
            Сильные темы
          </h2>
          <div className="space-y-2">
            {strongTopics.map((w) => (
              <div
                key={w.number}
                className="card px-4 py-3 text-sm flex items-center gap-3"
                style={{ background: 'var(--color-success-bg)' }}
              >
                <span
                  className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
                  style={{ background: 'var(--color-success-bg)', color: 'var(--color-success)' }}
                >
                  <Check size={14} strokeWidth={3} />
                </span>
                <div>
                  <span className="font-medium" style={{ color: 'var(--color-success-text)' }}>
                    {w.title}
                  </span>
                  <span className="ml-1" style={{ color: 'var(--color-success-text-light)' }}>
                    — {w.solved}/{w.totalTasks} ({w.pct}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Badges */}
      <h2 className="text-lg font-bold mb-3" style={{ color: 'var(--color-ink)' }}>
        Достижения
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
        {badgesData.map((badge) => (
          <Badge key={badge.id} badge={badge} earned={progress.badges.includes(badge.id)} />
        ))}
      </div>

      {/* Progress per lesson */}
      <h2 className="text-lg font-bold mb-3" style={{ color: 'var(--color-ink)' }}>
        Прогресс по занятиям
      </h2>
      <div className="card overflow-hidden mb-6">
        {allLessons.map((lesson, i) => {
          const lp = progress.lessons[lesson.id];
          return (
            <div
              key={lesson.id}
              className="flex items-center justify-between px-4 py-3"
              style={i < allLessons.length - 1 ? { borderBottom: '1px solid var(--color-border-light)' } : {}}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
                  style={
                    lp?.completed
                      ? { background: 'var(--color-success-bg)', color: 'var(--color-success)' }
                      : { background: 'var(--color-border-light)', color: 'var(--color-ink-faint)' }
                  }
                >
                  {lp?.completed ? <Check size={14} strokeWidth={3} /> : lesson.id}
                </span>
                <span className="text-sm" style={{ color: 'var(--color-ink)' }}>
                  {lesson.title}
                </span>
              </div>
              <span
                className="text-sm font-medium"
                style={{ color: lp?.completed ? 'var(--color-success)' : 'var(--color-ink-faint)' }}
              >
                {calcLessonPoints(lesson, lp)}/{lesson.maxPoints}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
