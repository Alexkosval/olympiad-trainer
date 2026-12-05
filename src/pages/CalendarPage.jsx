import { Link } from 'react-router-dom';
import calendarData from '../data/olympiad-calendar.json';

function getStatus(item) {
  const now = new Date();
  const start = new Date(item.date);
  const end = item.dateEnd ? new Date(item.dateEnd) : start;

  if (now > end) {
    return { label: 'Завершена', type: 'past' };
  }
  if (now >= start && now <= end) {
    return { label: 'Сейчас идёт', type: 'active' };
  }
  const days = Math.ceil((start - now) / (1000 * 60 * 60 * 24));
  if (days <= 30) {
    return { label: `через ${days} дн`, type: 'soon' };
  }
  return { label: formatDate(start), type: 'future' };
}

const statusStyles = {
  active: { background: '#34D399', color: 'white' },
  soon:   { background: '#FB923C', color: 'white' },
  future: { background: '#F1F5F9', color: 'var(--color-ink-muted)' },
  past:   { background: '#F1F5F9', color: 'var(--color-ink-faint)' },
};

const levelColors = {
  'начальный': '#10B981',
  'средний': '#3B82F6',
  'высокий': '#8B5CF6',
};

function formatDate(d) {
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

function formatDateRange(item) {
  const start = new Date(item.date);
  if (item.dateEnd) {
    const end = new Date(item.dateEnd);
    return `${formatDate(start)} — ${formatDate(end)}`;
  }
  return formatDate(start);
}

export default function CalendarPage() {
  const now = new Date();

  const sorted = [...calendarData].sort((a, b) => {
    const endA = new Date(a.dateEnd || a.date);
    const endB = new Date(b.dateEnd || b.date);
    const pastA = now > endA;
    const pastB = now > endB;
    if (pastA !== pastB) return pastA ? 1 : -1;
    return new Date(a.date) - new Date(b.date);
  });

  const upcoming = sorted.filter((item) => now <= new Date(item.dateEnd || item.date));
  const past = sorted.filter((item) => now > new Date(item.dateEnd || item.date));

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
        График олимпиад
      </h1>
      <p className="text-sm mb-6" style={{ color: 'var(--color-ink-faint)' }}>
        2026–2027 учебный год
      </p>

      {upcoming.length > 0 && (
        <div className="mb-8">
          <h2
            className="text-xs font-semibold uppercase tracking-wider mb-3"
            style={{ color: 'var(--color-ink-faint)' }}
          >
            Предстоящие
          </h2>

          {/* Timeline */}
          <div className="relative pl-5">
            {/* Vertical line */}
            <div
              className="absolute left-[7px] top-2 bottom-2 w-0.5 rounded-full"
              style={{ background: '#E2E8F0' }}
            />

            {upcoming.map((item, i) => {
              const status = getStatus(item);
              return (
                <div key={i} className="relative mb-4 last:mb-0">
                  {/* Dot */}
                  <div
                    className="absolute -left-5 top-4 w-3.5 h-3.5 rounded-full border-2 border-white"
                    style={{
                      background: status.type === 'active' ? '#10B981' :
                                  status.type === 'soon' ? '#F97316' : '#CBD5E1',
                      boxShadow: 'none',
                    }}
                  />

                  <div className="card p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-sm" style={{ color: 'var(--color-ink)' }}>
                        {item.name}
                      </h3>
                      <span
                        className="text-xs font-semibold px-2.5 py-1 rounded-lg flex-shrink-0 ml-2"
                        style={statusStyles[status.type]}
                      >
                        {status.label}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs mb-2" style={{ color: 'var(--color-ink-muted)' }}>
                      <span>{formatDateRange(item)}</span>
                      <span>Классы: {item.classes}</span>
                      <span>{item.format}</span>
                      <span className="font-medium" style={{ color: levelColors[item.level] || 'var(--color-ink-muted)' }}>
                        {item.level}
                      </span>
                    </div>
                    {item.note && (
                      <p className="text-xs mb-2" style={{ color: 'var(--color-ink-faint)' }}>
                        {item.note}
                      </p>
                    )}
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium transition-colors duration-200"
                      style={{ color: '#F97316' }}
                    >
                      {item.url.replace('https://', '')}
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {past.length > 0 && (
        <div className="mb-6">
          <h2
            className="text-xs font-semibold uppercase tracking-wider mb-3"
            style={{ color: 'var(--color-ink-faint)' }}
          >
            Завершённые
          </h2>
          <div className="space-y-2">
            {past.map((item, i) => (
              <div key={i} className="card p-4" style={{ opacity: 0.55 }}>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-sm" style={{ color: 'var(--color-ink-muted)' }}>
                      {item.name}
                    </h3>
                    <span className="text-xs" style={{ color: 'var(--color-ink-faint)' }}>
                      {formatDateRange(item)} · {item.classes}
                    </span>
                  </div>
                  <span className="text-xs" style={{ color: 'var(--color-ink-faint)' }}>
                    Завершена
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
