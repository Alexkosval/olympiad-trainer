import { useState, useEffect, useMemo } from 'react';
import { ShieldCheck, BookOpen, FileCheck, PenLine, Check } from 'lucide-react';
import { getAllLessons } from '../utils/lessonLoader';

function parseProgress(p) {
  const lessons = p.lessons || {};
  const completedCount = Object.values(lessons).filter((l) => l.completed).length;
  const solvedTasks = Object.values(lessons).reduce(
    (sum, l) => sum + Object.values(l.tasks || {}).filter((v) => v === true).length,
    0
  );
  return { totalPoints: p.totalPoints || 0, completedCount, solvedTasks };
}

function timeAgo(dateStr) {
  if (!dateStr) return '—';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'только что';
  if (mins < 60) return `${mins} мин назад`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} ч назад`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} дн назад`;
  return new Date(dateStr).toLocaleDateString('ru-RU');
}

export default function AdminPage() {
  const [token, setToken] = useState(() => sessionStorage.getItem('admin-token') || '');
  const [authed, setAuthed] = useState(false);
  const [passInput, setPassInput] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sortKey, setSortKey] = useState('updatedAt');
  const [sortAsc, setSortAsc] = useState(false);
  const [expandedUser, setExpandedUser] = useState(null);

  const allLessons = getAllLessons();
  const totalLessons = allLessons.length;
  const lessonMap = useMemo(() => {
    const m = {};
    allLessons.forEach((l) => { m[l.id] = l; });
    return m;
  }, [allLessons]);

  const fetchUsers = async (t) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/users', {
        headers: { 'x-admin-token': t },
      });
      if (res.status === 401) {
        setAuthed(false);
        sessionStorage.removeItem('admin-token');
        setError('Неверный пароль');
        setLoading(false);
        return;
      }
      const data = await res.json();
      setUsers(data.users || []);
      setAuthed(true);
    } catch {
      setError('Ошибка загрузки');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (token) fetchUsers(token);
  }, []);

  const handleLogin = () => {
    if (!passInput.trim()) return;
    const t = passInput.trim();
    setToken(t);
    sessionStorage.setItem('admin-token', t);
    fetchUsers(t);
  };

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(key === 'name');
    }
  };

  const enriched = useMemo(() => {
    return users.map((u) => ({
      ...u,
      ...parseProgress(u.progress),
    }));
  }, [users]);

  const sorted = useMemo(() => {
    const arr = [...enriched];
    arr.sort((a, b) => {
      let va = a[sortKey];
      let vb = b[sortKey];
      if (sortKey === 'name') {
        va = (va || '').toLowerCase();
        vb = (vb || '').toLowerCase();
      }
      if (sortKey === 'updatedAt') {
        va = va ? new Date(va).getTime() : 0;
        vb = vb ? new Date(vb).getTime() : 0;
      }
      if (va < vb) return sortAsc ? -1 : 1;
      if (va > vb) return sortAsc ? 1 : -1;
      return 0;
    });
    return arr;
  }, [enriched, sortKey, sortAsc]);

  // Stats
  const totalUsers = users.length;
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const activeWeek = users.filter((u) => u.updatedAt && new Date(u.updatedAt).getTime() > weekAgo).length;
  const avgPoints = totalUsers > 0 ? Math.round(enriched.reduce((s, u) => s + u.totalPoints, 0) / totalUsers) : 0;

  if (!authed) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: '#FEF9C3' }}>
          <ShieldCheck size={32} color="#CA8A04" />
        </div>
        <h1 className="text-xl font-bold text-slate-800 mb-4">Админ-панель</h1>
        {error && <p className="text-red-500 text-sm mb-3">{error}</p>}
        <div className="w-full max-w-xs">
          <input
            type="password"
            value={passInput}
            onChange={(e) => setPassInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
            placeholder="Пароль"
            className="w-full px-4 py-3 border-2 border-slate-200 rounded-lg text-center focus:outline-none focus:border-blue-400 mb-3"
            autoFocus
          />
          <button
            onClick={handleLogin}
            disabled={!passInput.trim() || loading}
            className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-40"
          >
            {loading ? 'Проверка...' : 'Войти'}
          </button>
        </div>
      </div>
    );
  }

  const SortHeader = ({ label, field }) => (
    <th
      className="text-left px-3 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wide cursor-pointer hover:text-slate-700 select-none"
      onClick={() => handleSort(field)}
    >
      {label} {sortKey === field ? (sortAsc ? '↑' : '↓') : ''}
    </th>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-slate-800">Админ-панель</h1>
        <button
          onClick={() => fetchUsers(token)}
          disabled={loading}
          className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg text-sm hover:bg-slate-200 disabled:opacity-40"
        >
          {loading ? 'Загрузка...' : 'Обновить'}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <div className="text-2xl font-bold text-slate-800">{totalUsers}</div>
          <div className="text-xs text-slate-400">пользователей</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <div className="text-2xl font-bold text-slate-800">{activeWeek}</div>
          <div className="text-xs text-slate-400">активных за 7 дн</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <div className="text-2xl font-bold text-slate-800">{avgPoints}</div>
          <div className="text-xs text-slate-400">средний балл</div>
        </div>
      </div>

      {error && <p className="text-red-500 text-sm mb-3">{error}</p>}

      {/* Users table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <SortHeader label="Имя" field="name" />
              <SortHeader label="Код" field="code" />
              <SortHeader label="Баллы" field="totalPoints" />
              <SortHeader label="Занятий" field="completedCount" />
              <SortHeader label="Задач" field="solvedTasks" />
              <SortHeader label="Активность" field="updatedAt" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sorted.map((u) => (
              <UserRow
                key={u.code}
                user={u}
                totalLessons={totalLessons}
                expanded={expandedUser === u.code}
                onToggle={() => setExpandedUser(expandedUser === u.code ? null : u.code)}
                lessonMap={lessonMap}
                allLessons={allLessons}
              />
            ))}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-8 text-slate-400">Пользователей пока нет</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function UserRow({ user, totalLessons, expanded, onToggle, lessonMap, allLessons }) {
  return (
    <>
      <tr
        className="hover:bg-slate-50 cursor-pointer transition-colors"
        onClick={onToggle}
      >
        <td className="px-3 py-3 text-sm font-medium text-slate-800">{user.name}</td>
        <td className="px-3 py-3 text-sm font-mono text-slate-500">{user.code}</td>
        <td className="px-3 py-3 text-sm text-slate-700 font-semibold">{user.totalPoints}</td>
        <td className="px-3 py-3 text-sm text-slate-600">{user.completedCount}/{totalLessons}</td>
        <td className="px-3 py-3 text-sm text-slate-600">{user.solvedTasks}</td>
        <td className="px-3 py-3 text-sm text-slate-400">{timeAgo(user.updatedAt)}</td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={6} className="bg-slate-50 px-3 py-3">
            <LessonDetails progress={user.progress} lessonMap={lessonMap} allLessons={allLessons} />
          </td>
        </tr>
      )}
    </>
  );
}

function LessonDetails({ progress, lessonMap, allLessons }) {
  const lessons = progress.lessons || {};

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {allLessons.map((lesson) => {
        const lp = lessons[lesson.id];
        if (!lp) {
          return (
            <div key={lesson.id} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-slate-100">
              <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center text-xs">{lesson.id}</span>
              <span className="text-sm text-slate-400">{lesson.title}</span>
            </div>
          );
        }

        const tasks = lesson.tasks || [];
        const solvedCount = Object.values(lp.tasks || {}).filter((v) => v === true).length;
        const quizScore = lp.quizScore || 0;
        const quizTotal = lp.quizTotal || (lesson.quiz?.length || 0);

        return (
          <div key={lesson.id} className="px-3 py-2 rounded-lg bg-white border border-slate-100">
            <div className="flex items-center gap-2 mb-1">
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                lp.completed ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'
              }`}>
                {lp.completed ? <Check size={14} strokeWidth={3} /> : lesson.id}
              </span>
              <span className="text-sm font-medium text-slate-700">{lesson.title}</span>
            </div>
            <div className="flex gap-3 text-xs text-slate-400 ml-7">
              <span className="inline-flex items-center gap-1"><BookOpen size={14} /> {lp.theoryRead ? 'да' : 'нет'}</span>
              <span className="inline-flex items-center gap-1"><FileCheck size={14} /> {quizScore}/{quizTotal}</span>
              <span className="inline-flex items-center gap-1"><PenLine size={14} /> {solvedCount}/{tasks.length}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
