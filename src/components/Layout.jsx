import { Link, useLocation } from 'react-router-dom';
import { Star } from 'lucide-react';

function LogoIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <path d="M24 10a2 2 0 0 1 1.97 1.658l.706 4.236a8 8 0 0 0 5.43 5.43l4.236.706a2 2 0 0 1 0 3.94l-4.236.706a8 8 0 0 0-5.43 5.43l-.706 4.236a2 2 0 0 1-3.94 0l-.706-4.236a8 8 0 0 0-5.43-5.43l-4.236-.706a2 2 0 0 1 0-3.94l4.236-.706a8 8 0 0 0 5.43-5.43l.706-4.236A2 2 0 0 1 24 10z" fill="#6366F1"/>
    </svg>
  );
}

function diceBearUrl(name) {
  const seed = encodeURIComponent(name || 'default');
  return `https://api.dicebear.com/9.x/adventurer/svg?seed=${seed}&backgroundColor=f1f5f9`;
}

export default function Layout({ children, progress }) {
  const location = useLocation();

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-canvas)' }}>
      <header className="sticky top-0 z-50" style={{ background: 'var(--color-surface)', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
        <div className="max-w-2xl mx-auto px-5 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 no-underline">
            <span className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm" style={{ background: 'var(--color-brand-bg)' }}>
              <LogoIcon size={22} />
            </span>
            <span className="font-bold text-base hidden sm:inline" style={{ color: 'var(--color-ink)' }}>
              Олимпиадная мастерская
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            {progress.grade && (
              <span
                className="text-xs font-bold px-2 py-0.5 rounded-full"
                style={{ background: 'var(--color-brand-bg)', color: 'var(--color-brand)' }}
              >
                {progress.grade} класс
              </span>
            )}
            {progress.name && progress.totalPoints > 0 && (
              <div
                className="flex items-center gap-1 px-2.5 py-1 rounded-full"
                style={{ background: 'var(--color-reward-bg)', border: '1px solid var(--color-reward-border)' }}
              >
                <Star size={12} color="var(--color-reward)" fill="var(--color-reward)" />
                <span className="text-sm font-extrabold" style={{ color: 'var(--color-reward-accent)' }}>
                  {progress.totalPoints}
                </span>
              </div>
            )}
            <Link to="/profile" className="no-underline">
              {progress.name ? (
                <img
                  src={diceBearUrl(progress.name)}
                  alt={progress.name}
                  className="w-9 h-9 rounded-full transition-all duration-200"
                  style={{
                    background: 'var(--color-border-light)',
                    border: location.pathname === '/profile' ? '2px solid var(--color-brand)' : '2px solid transparent',
                  }}
                />
              ) : (
                <span
                  className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold"
                  style={{ background: 'var(--color-border-light)', color: 'var(--color-ink-muted)' }}
                >
                  ?
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-5 py-7 animate-fade-in">
        {children}
      </main>
    </div>
  );
}
