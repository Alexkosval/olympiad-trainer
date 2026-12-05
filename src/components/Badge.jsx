import {
  Footprints, Zap, Star, Crown,
  Equal, Divide, Brain, Target,
  Timer, CalendarCheck, CheckCircle
} from 'lucide-react';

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

export default function Badge({ badge, earned }) {
  const iconData = BADGE_ICONS[badge.id];

  return (
    <div
      className="card flex items-center gap-3 p-4 transition-all duration-200"
      style={
        earned
          ? { background: 'var(--color-cta-bg)' }
          : { opacity: 0.45 }
      }
    >
      {iconData ? (
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: earned ? iconData.bg : 'var(--color-border-light)' }}
        >
          <iconData.Icon size={20} color={earned ? iconData.color : 'var(--color-ink-faint)'} />
        </div>
      ) : (
        <span className="text-2xl">{badge.icon}</span>
      )}
      <div className="flex-1">
        <div
          className="font-semibold text-sm"
          style={{ color: earned ? 'var(--color-cta-text)' : 'var(--color-ink-faint)' }}
        >
          {badge.name}
        </div>
        <div className="text-xs" style={{ color: 'var(--color-ink-faint)' }}>
          {badge.description}
        </div>
      </div>
      {earned && (
        <CheckCircle size={20} color="var(--color-success)" className="flex-shrink-0" />
      )}
    </div>
  );
}
