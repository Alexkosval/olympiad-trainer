import { Link } from 'react-router-dom';
import { Trophy, Check } from 'lucide-react';
import { getAllOlympiads } from '../utils/olympiadLoader';

export default function OlympiadsPage({ progress }) {
  const olympiads = getAllOlympiads();
  const results = progress.olympiads || {};

  return (
    <div>
      <Link
        to="/"
        className="text-sm mb-4 inline-block transition-colors duration-200"
        style={{ color: 'var(--color-ink-faint)' }}
      >
        ← Главная
      </Link>

      <h1 className="text-xl font-bold mb-1" style={{ color: 'var(--color-ink)' }}>
        Попробовать олимпиаду
      </h1>
      <p className="text-sm mb-6" style={{ color: 'var(--color-ink-faint)' }}>
        Реши задачи настоящих олимпиад прошлых лет
      </p>

      <div className="space-y-3">
        {olympiads.map((ol) => {
          const result = results[ol.id];
          const done = result != null;
          return (
            <Link
              key={ol.id}
              to={`/olympiads/${ol.id}`}
              className="block card card-hover p-5 no-underline group"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2.5 mb-1">
                    <span
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
                      style={
                        done
                          ? { background: '#ECFDF5', color: '#10B981' }
                          : { background: '#FFF1E6', color: '#F97316' }
                      }
                    >
                      {done ? <Check size={14} strokeWidth={3} /> : <Trophy size={16} color="#8B5CF6" />}
                    </span>
                    <h3 className="font-semibold" style={{ color: 'var(--color-ink)' }}>
                      {ol.title}
                    </h3>
                  </div>
                  <div className="ml-9 flex items-center gap-2 text-sm" style={{ color: 'var(--color-ink-faint)' }}>
                    <span>{ol.source} · {ol.tasks.length} задач</span>
                    <span
                      className="text-xs font-bold px-1.5 py-0.5 rounded-full"
                      style={{ background: 'var(--color-brand-bg)', color: 'var(--color-brand)' }}
                    >
                      {ol.grade || 6} класс
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  {done ? (
                    <div
                      className="text-sm font-bold px-2.5 py-1 rounded-lg"
                      style={{ background: '#ECFDF5', color: '#059669' }}
                    >
                      {result.score}/{result.total}
                    </div>
                  ) : null}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
