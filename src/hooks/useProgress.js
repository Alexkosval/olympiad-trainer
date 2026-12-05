import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';

const STORAGE_KEY = 'olympiad-progress';

const defaultProgress = {
  name: '',
  email: '',
  grade: null,
  updatedAt: null,
  totalPoints: 0,
  lessons: {},
  badges: [],
  streak: 0,
  lastActivityDate: null,
  consecutiveDays: 0,
};

const PROGRESS_KEYS = ['totalPoints', 'lessons', 'badges', 'streak', 'lastActivityDate', 'consecutiveDays', 'olympiads', 'onboarding'];

function loadLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...defaultProgress, ...JSON.parse(raw) };
  } catch {}
  return { ...defaultProgress };
}

function saveLocal(progress) {
  const data = { ...progress, updatedAt: new Date().toISOString() };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  return data;
}

function extractProgress(obj) {
  const out = {};
  for (const k of PROGRESS_KEYS) {
    if (obj[k] !== undefined) out[k] = obj[k];
  }
  return out;
}

function calcQuizPoints(score, total) {
  if (total === 0) return 0;
  const pct = score / total;
  if (pct >= 1) return 3;
  if (pct >= 0.75) return 2;
  if (pct >= 0.5) return 1;
  return 0;
}

export function useProgress() {
  const [progress, setProgress] = useState(loadLocal);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [lastBadge, setLastBadge] = useState(null);
  const [syncStatus, setSyncStatus] = useState('idle');
  const syncTimer = useRef(null);
  const userRef = useRef(null);

  useEffect(() => { userRef.current = user; }, [user]);

  const fetchCloud = useCallback(async (userId) => {
    try {
      const { data } = await supabase
        .from('users')
        .select('name, email, grade, progress, updated_at')
        .eq('user_id', userId)
        .single();
      if (data) {
        const merged = {
          ...defaultProgress,
          ...(data.progress || {}),
          name: data.name,
          email: data.email || '',
          grade: data.grade,
        };
        setProgress(merged);
        saveLocal(merged);
        setSyncStatus('synced');
      }
    } catch {
      setSyncStatus('error');
    }
  }, []);

  // Auth state listener
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const u = session?.user || null;
      setUser(u);
      userRef.current = u;
      if (u) fetchCloud(u.id);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      const u = session?.user || null;
      setUser(u);
      userRef.current = u;
      if (event === 'SIGNED_IN' && u) fetchCloud(u.id);
      if (event === 'SIGNED_OUT') {
        localStorage.removeItem(STORAGE_KEY);
        setProgress({ ...defaultProgress });
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchCloud]);

  const syncToCloud = useCallback((data) => {
    const u = userRef.current;
    if (!u) return;
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(async () => {
      setSyncStatus('syncing');
      try {
        const { error } = await supabase
          .from('users')
          .update({
            name: data.name,
            grade: data.grade,
            progress: extractProgress(data),
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', u.id);
        setSyncStatus(error ? 'error' : 'synced');
      } catch {
        setSyncStatus('error');
      }
    }, 500);
  }, []);

  const update = useCallback((fn) => {
    setProgress((prev) => {
      const next = fn(prev);
      const saved = saveLocal(next);
      syncToCloud(saved);
      return saved;
    });
  }, [syncToCloud]);

  // === Auth ===

  const register = useCallback(async (name, email, password, grade) => {
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: 'https://olympiad-trainer-eight.vercel.app/',
      },
    });
    if (authError) {
      if (authError.message.includes('already registered')) throw new Error('Этот email уже зарегистрирован');
      throw new Error(authError.message);
    }
    const userId = authData.user?.id;
    if (!userId) throw new Error('Ошибка регистрации');

    const { error: dbError } = await supabase.from('users').insert({
      user_id: userId,
      name: name.trim(),
      email,
      grade,
      progress: {},
    });
    if (dbError) throw new Error(dbError.message);

    const newProgress = { ...defaultProgress, name: name.trim(), email, grade };
    setProgress(newProgress);
    saveLocal(newProgress);
  }, []);

  const login = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      const msg = error.message;
      if (msg === 'Invalid login credentials') throw new Error('Неверный email или пароль');
      if (msg === 'Email not confirmed') throw new Error('Email не подтверждён. Проверь почту и нажми на ссылку для подтверждения.');
      throw new Error(msg);
    }
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    localStorage.removeItem(STORAGE_KEY);
    setProgress({ ...defaultProgress });
  }, []);

  const resetPassword = useCallback(async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw new Error(error.message);
  }, []);

  // === Progress ===

  const markTheoryRead = useCallback((lessonId) => {
    update((p) => {
      const lessonKey = String(lessonId);
      const lesson = p.lessons[lessonKey] || { completed: false, points: 0, tasks: {}, quizScore: null, quizPoints: 0, theoryRead: false };
      if (lesson.theoryRead) return p;
      const pts = 2;
      return {
        ...p,
        totalPoints: p.totalPoints + pts,
        lessons: { ...p.lessons, [lessonKey]: { ...lesson, theoryRead: true, points: lesson.points + pts } },
      };
    });
  }, [update]);

  const saveQuizScore = useCallback((lessonId, score, total) => {
    update((p) => {
      const lessonKey = String(lessonId);
      const lesson = p.lessons[lessonKey] || { completed: false, points: 0, tasks: {}, quizScore: null, quizPoints: 0, quizAttempts: 0, theoryRead: false };
      const attempts = (lesson.quizAttempts || 0) + 1;
      if (attempts > 2) return p;
      const newPts = calcQuizPoints(score, total);
      const oldPts = lesson.quizPoints || 0;
      const bestPts = Math.max(oldPts, newPts);
      const bestScore = newPts >= oldPts ? score : lesson.quizScore;
      const pointsDiff = bestPts - oldPts;
      return {
        ...p,
        totalPoints: p.totalPoints + pointsDiff,
        lessons: { ...p.lessons, [lessonKey]: { ...lesson, quizScore: bestScore, quizTotal: total, quizPoints: bestPts, quizAttempts: attempts, points: lesson.points + pointsDiff } },
      };
    });
  }, [update]);

  const completeTask = useCallback((lessonId, taskId, points, wasCorrect) => {
    update((p) => {
      const lessonKey = String(lessonId);
      const lesson = p.lessons[lessonKey] || { completed: false, points: 0, tasks: {}, quizScore: null, quizPoints: 0, theoryRead: false };
      if (lesson.tasks[taskId]) return p;
      if (!wasCorrect) {
        return {
          ...p,
          streak: 0,
          lessons: { ...p.lessons, [lessonKey]: { ...lesson, tasks: { ...lesson.tasks, [taskId]: 'wrong' } } },
        };
      }
      const newTasks = { ...lesson.tasks, [taskId]: true };
      const newLessonPoints = lesson.points + points;
      const newTotal = p.totalPoints + points;
      const newStreak = p.streak + 1;
      const today = new Date().toDateString();
      let consecutiveDays = p.consecutiveDays;
      if (p.lastActivityDate !== today) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        consecutiveDays = p.lastActivityDate === yesterday.toDateString() ? consecutiveDays + 1 : 1;
      }
      return {
        ...p,
        totalPoints: newTotal,
        streak: newStreak,
        lastActivityDate: today,
        consecutiveDays,
        lessons: { ...p.lessons, [lessonKey]: { ...lesson, points: newLessonPoints, tasks: newTasks } },
      };
    });
  }, [update]);

  const markLessonComplete = useCallback((lessonId, bonusPoints = 0) => {
    update((p) => {
      const lessonKey = String(lessonId);
      const lesson = p.lessons[lessonKey] || { completed: false, points: 0, tasks: {}, quizScore: null, quizPoints: 0, theoryRead: false };
      return {
        ...p,
        totalPoints: p.totalPoints + bonusPoints,
        lessons: { ...p.lessons, [lessonKey]: { ...lesson, completed: true, points: lesson.points + bonusPoints } },
      };
    });
  }, [update]);

  const awardBadge = useCallback((badgeId) => {
    update((p) => {
      if (p.badges.includes(badgeId)) return p;
      return { ...p, badges: [...p.badges, badgeId] };
    });
    setLastBadge(badgeId);
  }, [update]);

  const clearLastBadge = useCallback(() => { setLastBadge(null); }, []);

  const saveOlympiadResult = useCallback((olympiadId, score, total) => {
    update((p) => {
      const prev = p.olympiads || {};
      const existing = prev[olympiadId];
      if (existing && existing.score >= score) return p;
      return { ...p, olympiads: { ...prev, [olympiadId]: { score, total } } };
    });
  }, [update]);

  const completeOnboarding = useCallback((score, total, bonusPoints) => {
    update((p) => {
      if (p.onboarding?.completed) return p;
      return {
        ...p,
        totalPoints: p.totalPoints + bonusPoints,
        onboarding: { score, total, completed: true },
        badges: p.badges.includes('first_challenge') ? p.badges : [...p.badges, 'first_challenge'],
      };
    });
    setLastBadge('first_challenge');
  }, [update]);

  const resetProgress = useCallback(() => {
    update((p) => ({ ...defaultProgress, name: p.name, email: p.email, grade: p.grade }));
  }, [update]);

  return {
    progress,
    user,
    authLoading,
    lastBadge,
    syncStatus,
    register,
    login,
    logout,
    resetPassword,
    markTheoryRead,
    completeTask,
    markLessonComplete,
    saveQuizScore,
    saveOlympiadResult,
    completeOnboarding,
    awardBadge,
    clearLastBadge,
    resetProgress,
  };
}
