import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { BookOpen, PenLine, Puzzle, ClipboardList, Sparkles, Check, X as XIcon, AlertTriangle } from 'lucide-react';
import Confetti from '../components/Confetti';
import { pluralBall } from '../utils/plural';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import TheoryView from '../components/TheoryView';
import QuizView from '../components/QuizView';
import TaskView from '../components/TaskView';
import PointsBreakdown from '../components/PointsBreakdown';
import { getLesson, getAllLessons } from '../utils/lessonLoader';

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

const TAB_ICONS = {
  theory: <BookOpen size={16} />,
  quiz: <PenLine size={16} />,
  tasks: <Puzzle size={16} />,
  review: <ClipboardList size={16} />,
};

const TABS = [
  { id: 'theory', label: 'Теория' },
  { id: 'quiz', label: 'Тест' },
  { id: 'tasks', label: 'Задачи' },
  { id: 'review', label: 'Разбор' },
];

export default function Lesson({ progress, markTheoryRead, completeTask, markLessonComplete, saveQuizScore, awardBadge }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const lessonId = parseInt(id);
  const lesson = getLesson(lessonId);
  const [tab, setTab] = useState('theory');
  const [showConfetti, setShowConfetti] = useState(false);
  const confettiShown = useRef(false);
  const [quizState, setQuizState] = useState(null);

  useEffect(() => {
    setTab('theory');
    confettiShown.current = false;
    setQuizState(null);
    window.scrollTo(0, 0);
  }, [lessonId]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  if (!lesson) {
    return (
      <div className="text-center py-12">
        <p className="mb-4" style={{ color: 'var(--color-ink-muted)' }}>Занятие не найдено</p>
        <button onClick={() => navigate('/')} style={{ color: 'var(--color-cta)' }}>← На главную</button>
      </div>
    );
  }

  const grade = progress.grade || 6;
  const allLessons = getAllLessons(grade);
  const currentIndex = allLessons.findIndex((l) => l.id === lesson?.id);
  const nextLessonInList = currentIndex >= 0 && currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;

  const lessonProgress = progress.lessons[lessonId];

  const theoryDone = lessonProgress?.theoryRead === true;
  const quizDone = lessonProgress?.quizScore !== null && lessonProgress?.quizScore !== undefined;
  const allTasksDone = lesson.tasks?.length > 0 && lesson.tasks.every((t) => lessonProgress?.tasks?.[t.id]);

  function getTabStatus(tabId) {
    if (tabId === 'theory' && theoryDone) return 'done';
    if (tabId === 'quiz' && quizDone) return 'done';
    if (tabId === 'tasks' && allTasksDone) return 'done';
    return null;
  }

  const handleTheoryDone = () => {
    markTheoryRead(lessonId);
    setTab('quiz');
  };

  const handleTaskComplete = (lId, taskId, points, wasCorrect) => {
    completeTask(lId, taskId, points, wasCorrect);
    if (!progress.badges.includes('first_step') && wasCorrect) {
      awardBadge('first_step');
    }
    const task = lesson.tasks?.find((t) => t.id === taskId);
    if (task && task.points >= 5 && wasCorrect && !progress.badges.includes('star_hour')) {
      awardBadge('star_hour');
    }
    if (wasCorrect && progress.streak + 1 >= 5 && !progress.badges.includes('five_streak')) {
      awardBadge('five_streak');
    }
    if (wasCorrect && progress.streak + 1 >= 10 && !progress.badges.includes('ten_streak')) {
      awardBadge('ten_streak');
    }
  };

  const handleAllTasksDone = () => {
    const lp = progress.lessons[lessonId] || { tasks: {} };
    const allCorrect = lesson.tasks?.every((t) => lp.tasks[t.id] === true);
    const bonus = allCorrect ? 3 : 0;
    markLessonComplete(lessonId, bonus);
    setTab('review');
    if (!confettiShown.current) {
      confettiShown.current = true;
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 2800);
    }
  };

  const handleQuizSave = (score, total) => {
    saveQuizScore(lessonId, score, total);
  };

  const handleQuizComplete = (score, total) => {
    setTab('tasks');
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-5">
        <button
          onClick={() => navigate('/learn')}
          className="text-sm mb-2 inline-block transition-colors duration-200"
          style={{ color: 'var(--color-ink-faint)' }}
        >
          ← Назад к списку
        </button>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--color-ink)' }}>
          {lesson.title}
        </h1>
      </div>

      {/* Points breakdown */}
      <PointsBreakdown lesson={lesson} lessonProgress={lessonProgress} />

      {/* Tabs — pill style */}
      <div
        className="flex gap-1 rounded-xl p-1 mb-6 overflow-x-auto"
        style={{ background: 'var(--color-border-light)' }}
      >
        {TABS.map((t) => {
          const status = getTabStatus(t.id);
          const isActive = tab === t.id;
          const isLocked = t.id === 'review' && !allTasksDone;
          return (
            <button
              key={t.id}
              onClick={() => !isLocked && setTab(t.id)}
              disabled={isLocked}
              className="flex-1 min-w-0 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap flex items-center justify-center gap-1.5"
              style={
                isLocked
                  ? { color: 'var(--color-ink-faint)', opacity: 0.45, cursor: 'not-allowed' }
                  : isActive
                  ? { background: 'var(--color-surface)', color: 'var(--color-cta)', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }
                  : { color: 'var(--color-ink-muted)' }
              }
            >
              {TAB_ICONS[t.id]}
              <span>{t.label}</span>
              {status === 'done' && (
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ background: 'var(--color-success)' }}
                />
              )}
              {t.id === 'quiz' && quizDone && (
                <span className="text-xs" style={{ color: 'var(--color-ink-faint)' }}>
                  {lessonProgress.quizScore}/{lessonProgress.quizTotal}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {tab === 'theory' && (
        <TheoryView lesson={lesson} onNext={handleTheoryDone} />
      )}
      {tab === 'quiz' && (
        <QuizView lesson={lesson} lessonProgress={lessonProgress} onSave={handleQuizSave} onComplete={handleQuizComplete} onBackToTheory={() => setTab('theory')} savedState={quizState} onStateChange={setQuizState} />
      )}
      {tab === 'tasks' && (
        <TaskView
          lesson={lesson}
          lessonProgress={lessonProgress}
          onTaskComplete={handleTaskComplete}
          onAllDone={handleAllTasksDone}
        />
      )}
      {tab === 'review' && (
        <div>
          {lessonProgress?.completed && (
            <div
              className="card p-6 mb-6 text-center"
              style={{ background: 'var(--color-success-bg)' }}
            >
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: 'var(--color-success-bg)' }}>
                <Sparkles size={28} color="var(--color-success)" />
              </div>
              <h2 className="text-xl font-bold mb-1" style={{ color: 'var(--color-success-text)' }}>
                Занятие пройдено!
              </h2>
              <p style={{ color: 'var(--color-success-text-light)' }}>
                Набрано баллов: {calcLessonPoints(lesson, lessonProgress)}
              </p>
            </div>
          )}
          <h2 className="text-lg font-bold mb-4" style={{ color: 'var(--color-ink)' }}>
            Разбор задач
          </h2>
          <div className="space-y-4">
            {lesson.tasks?.map((task, i) => (
              <details key={task.id} className="card overflow-hidden">
                <summary className="px-5 py-4 cursor-pointer transition-colors duration-200"
                  style={{ borderBottom: 'none' }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium" style={{ color: 'var(--color-ink)' }}>
                      Задача {i + 1} ({task.points} {pluralBall(task.points)})
                    </span>
                    <span
                      className="text-sm font-medium"
                      style={{
                        color: lessonProgress?.tasks?.[task.id] === true ? 'var(--color-success)' :
                               lessonProgress?.tasks?.[task.id] === 'wrong' ? 'var(--color-error)' : 'var(--color-ink-faint)'
                      }}
                    >
                      {lessonProgress?.tasks?.[task.id] === true ? <><Check size={14} strokeWidth={3} className="inline" /> верно</> :
                       lessonProgress?.tasks?.[task.id] === 'wrong' ? <><XIcon size={14} strokeWidth={3} className="inline" /> неверно</> : '—'}
                    </span>
                  </div>
                </summary>
                <div className="px-5 pb-5" style={{ borderTop: '1px solid var(--color-border-light)' }}>
                  <div className="prose prose-slate prose-sm max-w-none mt-3">
                    <div
                      className="rounded-xl p-3 mb-3 italic"
                      style={{ background: 'var(--color-canvas)', color: 'var(--color-ink-muted)' }}
                    >
                      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                        {task.text}
                      </ReactMarkdown>
                    </div>
                    {task.answer && (
                      <p className="font-medium" style={{ color: 'var(--color-ink)' }}>
                        Ответ: {task.answer}
                      </p>
                    )}
                    {task.solution && (
                      <div className="mt-2">
                        <p className="font-medium mb-1" style={{ color: 'var(--color-ink)' }}>Решение:</p>
                        <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                          {task.solution}
                        </ReactMarkdown>
                      </div>
                    )}
                    {task.solution2 && (
                      <details className="mt-3">
                        <summary className="text-sm font-medium cursor-pointer" style={{ color: 'var(--color-brand)' }}>
                          Альтернативное решение
                        </summary>
                        <div className="mt-2">
                          <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                            {task.solution2}
                          </ReactMarkdown>
                        </div>
                      </details>
                    )}
                    {task.mistakes && (
                      <div
                        className="mt-3 rounded-xl p-3 flex items-start gap-2"
                        style={{ background: 'var(--color-reward-bg)', border: '1px solid var(--color-reward-border)' }}
                      >
                        <AlertTriangle size={16} color="var(--color-reward)" className="mt-0.5 shrink-0" />
                        <div className="text-sm" style={{ color: 'var(--color-reward-text)' }}>
                          <p className="font-semibold mb-1">Типичная ошибка</p>
                          <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                            {task.mistakes}
                          </ReactMarkdown>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </details>
            ))}
          </div>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <button onClick={() => navigate('/learn')} className="btn-secondary text-base">
              ← К списку занятий
            </button>
            {nextLessonInList && (
              <button onClick={() => navigate(`/lesson/${nextLessonInList.id}`)} className="btn-primary text-base">
                Следующее занятие →
              </button>
            )}
          </div>
        </div>
      )}
      {showConfetti && <Confetti />}
    </div>
  );
}
