import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sun, Moon, Monitor, LogOut, AlertTriangle, Mail } from 'lucide-react';
import { pluralBall } from '../utils/plural';

const THEME_OPTIONS = [
  { value: 'auto', label: 'Авто', Icon: Monitor },
  { value: 'light', label: 'Светлая', Icon: Sun },
  { value: 'dark', label: 'Тёмная', Icon: Moon },
];

function ConfirmModal({ title, description, confirmLabel, confirmColor, onConfirm, onCancel, icon }) {
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-6"
      style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}
      onClick={onCancel}
    >
      <div className="card p-6 max-w-sm w-full animate-bounce-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 mb-4">
          {icon}
          <h3 className="font-bold text-lg" style={{ color: 'var(--color-ink)' }}>{title}</h3>
        </div>
        <p className="text-sm mb-6" style={{ color: 'var(--color-ink-muted)' }}>{description}</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 btn-secondary py-3">Отмена</button>
          <button onClick={onConfirm} className="flex-1 py-3 rounded-xl font-semibold transition-all duration-200" style={{ background: confirmColor, color: 'white' }}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage({ progress, resetProgress, logout, syncStatus, themeMode, setThemeMode }) {
  const [confirmAction, setConfirmAction] = useState(null);
  const navigate = useNavigate();

  const syncLabel = { synced: 'Синхронизировано', syncing: 'Сохранение...', error: 'Нет связи' };
  const syncColor = { synced: 'var(--color-success)', syncing: 'var(--color-reward)', error: 'var(--color-error)' };

  return (
    <div>
      <button onClick={() => navigate('/')} className="text-sm mb-4 inline-block transition-colors duration-200" style={{ color: 'var(--color-ink-faint)' }}>
        ← Главная
      </button>

      {/* Profile card */}
      <div className="card p-6 mb-6 text-center">
        <img
          src={`https://api.dicebear.com/9.x/adventurer/svg?seed=${encodeURIComponent(progress.name || 'default')}&backgroundColor=f1f5f9`}
          alt={progress.name}
          className="w-20 h-20 rounded-2xl mx-auto mb-3"
          style={{ background: 'var(--color-border-light)' }}
        />
        <h1 className="text-2xl font-bold" style={{ color: 'var(--color-ink)' }}>{progress.name}</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--color-ink-faint)' }}>
          {progress.grade || 6} класс · {progress.totalPoints} {pluralBall(progress.totalPoints)}
        </p>
      </div>

      {/* Account info */}
      <div className="card p-5 mb-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-sm" style={{ color: 'var(--color-ink)' }}>Аккаунт</h3>
          <div className="flex items-center gap-1.5">
            {syncStatus && syncColor[syncStatus] && (
              <>
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ background: syncColor[syncStatus], animation: syncStatus === 'syncing' ? 'pulse 2s infinite' : 'none' }}
                />
                <span className="text-xs" style={{ color: 'var(--color-ink-faint)' }}>{syncLabel[syncStatus]}</span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'var(--color-brand-bg)' }}>
            <Mail size={16} color="var(--color-brand)" />
          </div>
          <span className="text-sm" style={{ color: 'var(--color-ink-muted)' }}>{progress.email || '—'}</span>
        </div>
      </div>

      {/* Theme toggle */}
      <div className="card p-5 mb-6">
        <h3 className="font-semibold text-sm mb-3" style={{ color: 'var(--color-ink)' }}>Тема оформления</h3>
        <div className="flex gap-2">
          {THEME_OPTIONS.map(({ value, label, Icon }) => (
            <button
              key={value}
              onClick={() => setThemeMode(value)}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200"
              style={
                themeMode === value
                  ? { background: 'var(--color-brand-bg)', color: 'var(--color-brand)', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }
                  : { background: 'var(--color-canvas)', color: 'var(--color-ink-muted)' }
              }
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Logout */}
      <div className="mt-8">
        <button
          onClick={() => setConfirmAction('logout')}
          className="w-full card p-4 flex items-center justify-center gap-2 text-sm font-medium transition-colors duration-200"
          style={{ color: 'var(--color-ink-muted)' }}
        >
          <LogOut size={16} />
          Выйти из аккаунта
        </button>
      </div>

      {/* Reset */}
      <div className="text-center mt-6 mb-4">
        <button
          onClick={() => setConfirmAction('reset')}
          className="text-sm transition-colors duration-200"
          style={{ color: 'var(--color-error)', opacity: 0.6 }}
        >
          Сбросить прогресс
        </button>
      </div>

      {confirmAction === 'logout' && (
        <ConfirmModal
          title="Выйти из аккаунта?"
          description="Ты сможешь войти обратно по email и паролю."
          confirmLabel="Выйти"
          confirmColor="var(--color-brand)"
          icon={<LogOut size={22} color="var(--color-brand)" />}
          onCancel={() => setConfirmAction(null)}
          onConfirm={() => { logout(); navigate('/'); }}
        />
      )}
      {confirmAction === 'reset' && (
        <ConfirmModal
          title="Сбросить прогресс?"
          description="Все баллы, бейджи и результаты будут удалены. Это действие нельзя отменить."
          confirmLabel="Сбросить"
          confirmColor="var(--color-error)"
          icon={<AlertTriangle size={22} color="var(--color-error)" />}
          onCancel={() => setConfirmAction(null)}
          onConfirm={() => { resetProgress(); navigate('/'); }}
        />
      )}
    </div>
  );
}
