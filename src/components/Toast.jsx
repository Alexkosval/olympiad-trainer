import { useEffect, useState } from 'react';
import {
  Footprints, Zap, Star, Crown,
  Equal, Divide, Brain, Target,
  Timer, CalendarCheck
} from 'lucide-react';
import badgesData from '../data/badges.json';

const BADGE_ICONS = {
  first_step:    { Icon: Footprints,    color: '#F97316', bg: '#FFF1E6' },
  five_streak:   { Icon: Zap,           color: '#F97316', bg: '#FFF1E6' },
  star_hour:     { Icon: Star,          color: '#CA8A04', bg: '#FEF9C3' },
  ten_streak:    { Icon: Crown,         color: '#8B5CF6', bg: '#EDE9FE' },
  parity_master: { Icon: Equal,         color: '#3B82F6', bg: '#DBEAFE' },
  divisor:       { Icon: Divide,        color: '#EC4899', bg: '#FCE7F3' },
  logic:         { Icon: Brain,         color: '#8B5CF6', bg: '#EDE9FE' },
  control_hit:   { Icon: Target,        color: '#EF4444', bg: '#FEE2E2' },
  marathon:      { Icon: Timer,         color: '#F97316', bg: '#FFF1E6' },
  no_skip:       { Icon: CalendarCheck, color: '#10B981', bg: '#ECFDF5' },
};

export default function Toast({ badgeId, onDone }) {
  const [visible, setVisible] = useState(false);
  const badge = badgesData.find((b) => b.id === badgeId);

  useEffect(() => {
    if (!badgeId) return;
    requestAnimationFrame(() => setVisible(true));
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onDone, 400);
    }, 4000);
    return () => clearTimeout(timer);
  }, [badgeId, onDone]);

  if (!badge) return null;

  return (
    <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] transition-all duration-400 ${
      visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
    }`}>
      <div
        className="rounded-2xl px-6 py-4 flex items-center gap-4 min-w-[280px]"
        style={{
          background: 'white',
          boxShadow: '0 8px 32px rgba(249,115,22,0.2), 0 2px 8px rgba(0,0,0,0.08)',
          border: '1px solid #FFEDD5',
        }}
      >
        {BADGE_ICONS[badge.id] ? (
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: BADGE_ICONS[badge.id].bg }}
          >
            {(() => { const I = BADGE_ICONS[badge.id]; return <I.Icon size={24} color={I.color} />; })()}
          </div>
        ) : (
          <span className="text-4xl">{badge.icon}</span>
        )}
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#EA580C' }}>
            Новое достижение!
          </div>
          <div className="font-bold text-lg" style={{ color: 'var(--color-ink)' }}>
            {badge.name}
          </div>
          <div className="text-sm" style={{ color: 'var(--color-ink-faint)' }}>
            {badge.description}
          </div>
        </div>
      </div>
    </div>
  );
}
