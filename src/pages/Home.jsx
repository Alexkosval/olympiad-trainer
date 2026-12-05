import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Trophy, BarChart3, CalendarDays, Sparkles, Mail, ArrowRight, ChevronRight, Sprout, Ruler, Swords, Puzzle, Landmark, GraduationCap } from 'lucide-react';
import { getAllLessons } from '../utils/lessonLoader';
import { getAllOlympiads } from '../utils/olympiadLoader';
import { getRank, getNextRank, getRankProgress } from '../utils/ranks';
import { pluralBall } from '../utils/plural';
import calendarData from '../data/olympiad-calendar.json';
import Onboarding from '../components/Onboarding';

const RANK_ICONS = {
  'Новичок':                { Icon: Sprout,        color: '#10B981', bg: '#ECFDF5' },
  'Ученик Пифагора':       { Icon: Ruler,         color: '#3B82F6', bg: '#DBEAFE' },
  'Математический рыцарь': { Icon: Swords,        color: '#8B5CF6', bg: '#EDE9FE' },
  'Мастер логики':         { Icon: Puzzle,        color: '#F97316', bg: '#FFF1E6' },
  'Юный Архимед':          { Icon: Landmark,      color: '#CA8A04', bg: '#FEF9C3' },
  'Гений Мехмата':         { Icon: GraduationCap, color: '#EC4899', bg: '#FCE7F3' },
};

const inputStyle = {
  background: 'var(--color-surface)',
  border: '2px solid var(--color-border)',
  color: 'var(--color-ink)',
  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
};

export default function Home({ progress, register, login, resetPassword, completeOnboarding }) {
  const [mode, setMode] = useState('welcome'); // welcome | register | login | grade | forgot | confirmEmail
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [gradeInput, setGradeInput] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const allLessons = getAllLessons(progress.grade || 6);
  const rank = getRank(progress.totalPoints);
  const nextRank = getNextRank(progress.totalPoints);
  const rankPct = getRankProgress(progress.totalPoints);
  const ri = RANK_ICONS[rank.name];

  const handleRegister = async () => {
    if (!nameInput.trim() || !emailInput.trim() || !passwordInput || !gradeInput) return;
    if (passwordInput.length < 6) { setError('Пароль минимум 6 символов'); return; }
    setLoading(true);
    setError('');
    try {
      await register(nameInput.trim(), emailInput.trim().toLowerCase(), passwordInput, gradeInput);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  const handleLogin = async () => {
    if (!emailInput.trim() || !passwordInput) return;
    setLoading(true);
    setError('');
    try {
      await login(emailInput.trim().toLowerCase(), passwordInput);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  const handleForgotPassword = async () => {
    if (!emailInput.trim()) { setError('Введи email'); return; }
    setLoading(true);
    setError('');
    try {
      await resetPassword(emailInput.trim().toLowerCase());
      setResetSent(true);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  // === Auth screens ===
  if (!progress.name) {
    // Forgot password
    if (mode === 'forgot') {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6" style={{ background: 'var(--color-purple-bg)' }}>
            <Mail size={32} color="var(--color-purple)" />
          </div>
          <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-ink)' }}>
            Сброс пароля
          </h1>
          {resetSent ? (
            <div className="text-center">
              <p className="mb-6" style={{ color: 'var(--color-success-text)' }}>
                Письмо со ссылкой для сброса пароля отправлено!
              </p>
              <button onClick={() => { setMode('login'); setResetSent(false); }} className="text-sm" style={{ color: 'var(--color-cta)' }}>
                Вернуться ко входу
              </button>
            </div>
          ) : (
            <div className="w-full max-w-xs">
              <p className="mb-4 text-center text-sm" style={{ color: 'var(--color-ink-muted)' }}>
                Введи email, мы пришлём ссылку для сброса пароля
              </p>
              <input
                type="email"
                value={emailInput}
                onChange={(e) => { setEmailInput(e.target.value); setError(''); }}
                onKeyDown={(e) => e.key === 'Enter' && handleForgotPassword()}
                placeholder="Email"
                className="w-full px-4 py-3.5 rounded-xl text-base mb-3 focus:outline-none"
                style={inputStyle}
                autoFocus
              />
              {error && <p className="text-sm text-center mb-3" style={{ color: 'var(--color-error)' }}>{error}</p>}
              <button onClick={handleForgotPassword} disabled={loading} className="w-full btn-primary py-3.5 disabled:opacity-40 mb-3">
                {loading ? 'Отправка...' : 'Отправить'}
              </button>
              <button onClick={() => { setMode('login'); setError(''); }} className="w-full text-sm" style={{ color: 'var(--color-ink-faint)' }}>
                ← Назад
              </button>
            </div>
          )}
        </div>
      );
    }

    // Login
    if (mode === 'login') {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6" style={{ background: 'var(--color-purple-bg)' }}>
            <Mail size={32} color="var(--color-purple)" />
          </div>
          <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-ink)' }}>
            Вход
          </h1>
          <p className="mb-6" style={{ color: 'var(--color-ink-muted)' }}>
            Введи email и пароль
          </p>
          <div className="w-full max-w-xs">
            <input
              type="email"
              value={emailInput}
              onChange={(e) => { setEmailInput(e.target.value); setError(''); }}
              placeholder="Email"
              className="w-full px-4 py-3.5 rounded-xl text-base mb-3 focus:outline-none"
              style={inputStyle}
              autoFocus
            />
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => { setPasswordInput(e.target.value); setError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
              placeholder="Пароль"
              className="w-full px-4 py-3.5 rounded-xl text-base mb-3 focus:outline-none"
              style={inputStyle}
            />
            {error && <p className="text-sm text-center mb-3" style={{ color: 'var(--color-error)' }}>{error}</p>}
            <button onClick={handleLogin} disabled={!emailInput.trim() || !passwordInput || loading} className="w-full btn-primary text-lg py-3.5 disabled:opacity-40 mb-3">
              {loading ? 'Загрузка...' : 'Войти'}
            </button>
            <div className="flex justify-between">
              <button onClick={() => { setMode('welcome'); setError(''); }} className="text-sm" style={{ color: 'var(--color-ink-faint)' }}>
                ← Назад
              </button>
              <button onClick={() => { setMode('forgot'); setError(''); }} className="text-sm" style={{ color: 'var(--color-cta)' }}>
                Забыли пароль?
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Registration: grade selection
    if (mode === 'grade') {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 animate-fade-in" style={{ background: 'var(--color-brand-bg)' }}>
            <BookOpen size={32} color="var(--color-brand)" />
          </div>
          <h1 className="text-2xl font-bold mb-2 animate-fade-in" style={{ color: 'var(--color-ink)' }}>
            Привет, {nameInput.trim()}!
          </h1>
          <p className="mb-8 animate-fade-in" style={{ color: 'var(--color-ink-muted)' }}>
            В каком ты классе?
          </p>
          <div className="w-full max-w-xs flex flex-col gap-3">
            {[4, 6].map((g) => (
              <button
                key={g}
                onClick={() => { setGradeInput(g); setMode('register'); }}
                className="card card-hover p-5 text-left transition-all duration-200"
                style={{ border: '2px solid var(--color-border)' }}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: g === 4 ? 'var(--color-purple-bg)' : 'var(--color-brand-bg)' }}>
                    <span className="text-xl font-extrabold" style={{ color: g === 4 ? 'var(--color-purple)' : 'var(--color-brand)' }}>{g}</span>
                  </div>
                  <div>
                    <p className="font-bold" style={{ color: 'var(--color-ink)' }}>{g} класс</p>
                    <p className="text-sm" style={{ color: 'var(--color-ink-muted)' }}>
                      {g === 4 ? 'Основы олимпиадной математики' : 'Продвинутая олимпиадная программа'}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
          <button onClick={() => setMode('welcome')} className="mt-6 text-sm" style={{ color: 'var(--color-ink-faint)' }}>
            ← Назад
          </button>
        </div>
      );
    }

    // Registration: email + password
    if (mode === 'register') {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'var(--color-cta-bg)' }}>
            <Sparkles size={32} color="var(--color-cta)" />
          </div>
          <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-ink)' }}>
            Почти готово!
          </h1>
          <p className="mb-6 text-center text-sm" style={{ color: 'var(--color-ink-muted)' }}>
            Введи email и пароль, чтобы сохранять прогресс
          </p>
          <div className="w-full max-w-xs">
            <input
              type="email"
              value={emailInput}
              onChange={(e) => { setEmailInput(e.target.value); setError(''); }}
              placeholder="Email (родителя)"
              className="w-full px-4 py-3.5 rounded-xl text-base mb-3 focus:outline-none"
              style={inputStyle}
              autoFocus
            />
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => { setPasswordInput(e.target.value); setError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && handleRegister()}
              placeholder="Пароль (минимум 6 символов)"
              className="w-full px-4 py-3.5 rounded-xl text-base mb-3 focus:outline-none"
              style={inputStyle}
            />
            {error && <p className="text-sm text-center mb-3" style={{ color: 'var(--color-error)' }}>{error}</p>}
            <button
              onClick={handleRegister}
              disabled={!emailInput.trim() || !passwordInput || loading}
              className="w-full btn-primary text-lg py-3.5 disabled:opacity-40 mb-3"
            >
              {loading ? 'Создаём аккаунт...' : 'Начать занятия'}
            </button>
            <button onClick={() => setMode('grade')} className="w-full text-sm" style={{ color: 'var(--color-ink-faint)' }}>
              ← Назад
            </button>
          </div>
        </div>
      );
    }

    // Welcome
    const previewCards = [
      { num: getAllLessons(6).length, label: 'урока', icon: BookOpen, color: 'var(--color-brand)', bg: 'var(--color-brand-bg)' },
      { num: getAllOlympiads().length, label: 'олимпиад', icon: Trophy, color: 'var(--color-purple)', bg: 'var(--color-purple-bg)' },
      { num: 6, label: 'рангов', icon: Sparkles, color: 'var(--color-reward)', bg: 'var(--color-reward-bg)' },
    ];

    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-20 h-20 rounded-2xl flex items-center justify-center mb-5 animate-fade-in" style={{ background: 'var(--color-brand-bg)' }}>
          <svg width={44} height={44} viewBox="0 0 48 48" fill="none">
            <path d="M24 10a2 2 0 0 1 1.97 1.658l.706 4.236a8 8 0 0 0 5.43 5.43l4.236.706a2 2 0 0 1 0 3.94l-4.236.706a8 8 0 0 0-5.43 5.43l-.706 4.236a2 2 0 0 1-3.94 0l-.706-4.236a8 8 0 0 0-5.43-5.43l-4.236-.706a2 2 0 0 1 0-3.94l4.236-.706a8 8 0 0 0 5.43-5.43l.706-4.236A2 2 0 0 1 24 10z" fill="#6366F1"/>
          </svg>
        </div>
        <h1 className="text-2xl font-bold mb-2 text-center animate-fade-in" style={{ color: 'var(--color-ink)', animationDelay: '0.1s' }}>
          Олимпиадная мастерская
        </h1>
        <p className="mb-6 animate-fade-in" style={{ color: 'var(--color-ink-muted)', animationDelay: '0.2s' }}>
          Тренажёр для олимпиад по математике
        </p>
        <div className="flex gap-3 mb-8 stagger-in" style={{ animationDelay: '0.3s' }}>
          {previewCards.map((card) => (
            <div key={card.label} className="flex flex-col items-center gap-1.5 px-4 py-3 rounded-xl" style={{ background: card.bg }}>
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--color-surface)' }}>
                <card.icon size={16} color={card.color} />
              </div>
              <span className="text-lg font-extrabold" style={{ color: card.color }}>{card.num}</span>
              <span className="text-xs" style={{ color: 'var(--color-ink-muted)' }}>{card.label}</span>
            </div>
          ))}
        </div>
        <div className="w-full max-w-xs animate-fade-in" style={{ animationDelay: '0.5s' }}>
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && nameInput.trim() && setMode('grade')}
            placeholder="Как тебя зовут?"
            className="w-full px-4 py-3.5 rounded-xl text-lg text-center mb-4 focus:outline-none transition-shadow duration-200"
            style={inputStyle}
            onFocus={(e) => e.target.style.borderColor = 'var(--color-brand)'}
            onBlur={(e) => e.target.style.borderColor = 'var(--color-border)'}
            autoFocus
          />
          <button
            onClick={() => setMode('grade')}
            disabled={!nameInput.trim()}
            className="w-full btn-primary text-lg py-3.5 disabled:opacity-40 mb-4"
          >
            Далее
          </button>
          <button onClick={() => setMode('login')} className="w-full text-sm" style={{ color: 'var(--color-ink-faint)' }}>
            У меня уже есть аккаунт
          </button>
        </div>
      </div>
    );
  }

  // === Onboarding for new users ===
  if (!progress.onboarding?.completed) {
    return (
      <Onboarding
        name={progress.name}
        grade={progress.grade || 4}
        onComplete={(score, total, points) => completeOnboarding(score, total, points)}
      />
    );
  }

  // === Main hub ===
  const completedCount = Object.values(progress.lessons).filter((l) => l.completed).length;
  const totalLessons = allLessons.length;
  const solvedTasks = Object.values(progress.lessons).reduce(
    (sum, l) => sum + Object.values(l.tasks || {}).filter((v) => v === true).length, 0
  );
  const totalTasks = allLessons.reduce((sum, l) => sum + (l.tasks?.length || 0), 0);
  const olympiadResults = progress.olympiads || {};
  const olympiadsDone = Object.keys(olympiadResults).length;
  const totalOlympiads = getAllOlympiads().length;

  const inProgressLessons = allLessons.filter((l) => {
    const lp = progress.lessons[l.id];
    return lp && !lp.completed;
  });
  const nextLesson = inProgressLessons.length > 0
    ? inProgressLessons[inProgressLessons.length - 1]
    : allLessons.find((l) => !progress.lessons[l.id]?.completed);

  function getLessonStagePct(lesson, lp) {
    if (!lp) return 0;
    const theoryDone = lp.theoryRead === true;
    const quizDone = lp.quizScore !== null && lp.quizScore !== undefined;
    const tasks = lesson.tasks || [];
    const allTasksDone = tasks.length > 0 && tasks.every((t) => lp.tasks?.[t.id]);
    const stages = (theoryDone ? 1 : 0) + (quizDone ? 1 : 0) + (allTasksDone ? 1 : 0);
    return Math.round((stages / 3) * 100);
  }

  const nextLessonProgress = nextLesson ? progress.lessons[nextLesson.id] : null;
  const nextLessonStagePct = nextLesson ? getLessonStagePct(nextLesson, nextLessonProgress) : 0;
  const nextLessonStageLabel = (() => {
    if (!nextLessonProgress) return 'Не начато';
    const theoryDone = nextLessonProgress.theoryRead === true;
    const quizDone = nextLessonProgress.quizScore !== null && nextLessonProgress.quizScore !== undefined;
    const tasks = nextLesson?.tasks || [];
    const allTasksDone = tasks.length > 0 && tasks.every((t) => nextLessonProgress.tasks?.[t.id]);
    if (allTasksDone) return 'Все разделы пройдены';
    if (quizDone) return 'Осталось: задачи';
    if (theoryDone) return 'Осталось: тест и задачи';
    return 'Не начато';
  })();

  const hasStarted = Object.keys(progress.lessons).length > 0;
  const otherInProgress = inProgressLessons.length > 1 ? inProgressLessons.length - 1 : 0;

  return (
    <div>
      <h1 className="text-xl font-bold mb-5" style={{ color: 'var(--color-ink)' }}>
        Привет, {progress.name}!
      </h1>

      {hasStarted && ri && (
        <div className="card px-5 py-4 mb-5" style={{ background: ri.bg }}>
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'var(--color-surface)' }}>
              <ri.Icon size={24} color={ri.color} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold mb-1.5" style={{ color: 'var(--color-ink)' }}>{rank.name}</p>
              <div className="flex items-center gap-2.5">
                <div className="flex-1 h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--color-border)' }}>
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${rankPct}%`, background: ri.color }} />
                </div>
                <span className="text-xs font-semibold flex-shrink-0" style={{ color: ri.color }}>
                  {progress.totalPoints}{nextRank ? ` / ${nextRank.min}` : ''}
                </span>
              </div>
              {nextRank ? (
                <p className="text-xs mt-1.5" style={{ color: 'var(--color-ink-muted)' }}>
                  Ещё {nextRank.min - progress.totalPoints} {pluralBall(nextRank.min - progress.totalPoints)} до «{nextRank.name}»
                </p>
              ) : (
                <p className="text-xs mt-1.5" style={{ color: ri.color }}>Максимальный ранг!</p>
              )}
            </div>
          </div>
        </div>
      )}

      {hasStarted && nextLesson && (
        <div className="mb-6">
          <Link to={`/lesson/${nextLesson.id}`} className="block card card-hover p-5 no-underline">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'var(--color-cta-bg)' }}>
                <BookOpen size={20} color="var(--color-cta)" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-base truncate" style={{ color: 'var(--color-ink)' }}>{nextLesson.title}</p>
                <p className="text-xs" style={{ color: 'var(--color-ink-muted)' }}>Занятие {allLessons.indexOf(nextLesson) + 1}</p>
              </div>
            </div>
            <div className="mb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'var(--color-border)' }}>
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${nextLessonStagePct}%`, background: nextLessonStagePct === 100 ? 'var(--color-success)' : 'var(--color-cta)' }} />
                </div>
                <span className="text-xs flex-shrink-0" style={{ color: 'var(--color-ink-faint)' }}>{nextLessonStagePct}%</span>
              </div>
              <p className="text-xs mt-1.5" style={{ color: 'var(--color-ink-faint)' }}>{nextLessonStageLabel}</p>
            </div>
            <div className="flex items-center gap-1.5" style={{ color: 'var(--color-cta)' }}>
              <span className="text-sm font-semibold">{nextLessonProgress ? 'Продолжить' : 'Начать'}</span>
              <ArrowRight size={14} />
            </div>
          </Link>
          {otherInProgress > 0 && (
            <Link to="/learn" className="block text-center text-xs mt-2 no-underline" style={{ color: 'var(--color-ink-muted)' }}>
              Ещё {otherInProgress} {otherInProgress === 1 ? 'урок' : otherInProgress <= 4 ? 'урока' : 'уроков'} в работе
            </Link>
          )}
        </div>
      )}

      <div className="space-y-3">
        <Link to="/learn" className="block rounded-2xl p-5 no-underline transition-all duration-200" style={{ background: 'var(--color-brand-bg)', border: '1px solid var(--color-brand-bg-strong)' }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: 'var(--color-surface)' }}>
                <BookOpen size={20} color="var(--color-brand)" strokeWidth={2} />
              </div>
              <h3 className="font-bold text-lg" style={{ color: 'var(--color-brand-text)' }}>Занятия</h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-extrabold" style={{ color: 'var(--color-brand-dark)' }}>
                {completedCount}<span className="text-sm font-normal" style={{ color: 'var(--color-brand-light)' }}>/{totalLessons}</span>
              </span>
              <ChevronRight size={18} color="var(--color-brand-light)" />
            </div>
          </div>
          <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--color-brand-bg-strong)' }}>
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0}%`, background: 'var(--color-brand)' }} />
          </div>
          <p className="text-xs mt-2" style={{ color: 'var(--color-brand-dark)' }}>
            {totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0}% пройдено
          </p>
        </Link>

        <div className="grid grid-cols-2 gap-3">
          <Link to="/olympiads" className="block rounded-2xl p-5 no-underline flex flex-col justify-between transition-all duration-200" style={{ background: 'var(--color-purple-bg)', border: '1px solid var(--color-purple)' }}>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--color-surface)' }}>
                <Trophy size={18} color="var(--color-purple)" strokeWidth={2} />
              </div>
              <h3 className="font-bold text-base" style={{ color: 'var(--color-purple-text)' }}>Олимпиады</h3>
            </div>
            <span className="text-3xl font-extrabold" style={{ color: 'var(--color-purple)' }}>
              {olympiadsDone}<span className="text-sm font-normal">/{totalOlympiads}</span>
            </span>
          </Link>
          <Link to="/stats" className="block rounded-2xl p-5 no-underline flex flex-col justify-between transition-all duration-200" style={{ background: 'var(--color-sky-bg)', border: '1px solid var(--color-sky)' }}>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--color-surface)' }}>
                <BarChart3 size={18} color="var(--color-sky)" strokeWidth={2} />
              </div>
              <h3 className="font-bold text-base" style={{ color: 'var(--color-sky-text)' }}>Статистика</h3>
            </div>
            <span className="text-3xl font-extrabold" style={{ color: 'var(--color-sky)' }}>
              {solvedTasks}<span className="text-sm font-normal">/{totalTasks}</span>
            </span>
          </Link>
        </div>

        <Link to="/calendar" className="block rounded-2xl px-5 py-3.5 no-underline flex items-center justify-between transition-all duration-200" style={{ background: 'var(--color-success-bg)', border: '1px solid var(--color-success)' }}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--color-surface)' }}>
              <CalendarDays size={18} color="var(--color-success)" strokeWidth={2} />
            </div>
            <h3 className="font-bold text-base" style={{ color: 'var(--color-emerald-text)' }}>Календарь</h3>
            <span className="text-sm" style={{ color: 'var(--color-emerald-text)' }}>{calendarData.length} олимпиад</span>
          </div>
          <ChevronRight size={16} color="var(--color-success)" />
        </Link>
      </div>
    </div>
  );
}
