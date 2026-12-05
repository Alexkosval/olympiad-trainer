export default function ProgressBar({ value, max, label, color = 'brand' }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;

  const fills = {
    brand: '',
    green: 'bg-gradient-accent',
    blue: 'bg-gradient-to-r from-blue-400 to-blue-600',
  };

  return (
    <div>
      {label && (
        <div className="flex justify-between text-sm mb-1.5">
          <span style={{ color: 'var(--color-ink-muted)' }}>{label}</span>
          <span className="font-medium" style={{ color: 'var(--color-ink-faint)' }}>
            ещё {max - value} б.
          </span>
        </div>
      )}
      <div className="h-2.5 rounded-full overflow-hidden" style={{ background: '#F1F5F9' }}>
        <div
          className={`h-full rounded-full transition-all duration-700 ${fills[color] || ''}`}
          style={{ width: `${pct}%`, background: color === 'brand' || !fills[color] ? '#F97316' : undefined }}
        />
      </div>
    </div>
  );
}
