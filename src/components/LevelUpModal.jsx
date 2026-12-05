import { Sprout, Ruler, Swords, Puzzle, Landmark, GraduationCap } from 'lucide-react';
import Confetti from './Confetti';
import { pluralBall } from '../utils/plural';

const RANK_ICONS = {
  'Новичок':                { Icon: Sprout,        color: '#10B981', bg: '#ECFDF5' },
  'Ученик Пифагора':       { Icon: Ruler,         color: '#3B82F6', bg: '#DBEAFE' },
  'Математический рыцарь': { Icon: Swords,        color: '#8B5CF6', bg: '#EDE9FE' },
  'Мастер логики':         { Icon: Puzzle,        color: '#F97316', bg: '#FFF1E6' },
  'Юный Архимед':          { Icon: Landmark,      color: '#CA8A04', bg: '#FEF9C3' },
  'Гений Мехмата':         { Icon: GraduationCap, color: '#EC4899', bg: '#FCE7F3' },
};

export default function LevelUpModal({ rank, nextRank, points, onClose }) {
  const ri = RANK_ICONS[rank.name] || RANK_ICONS['Новичок'];
  const isMax = !nextRank;

  return (
    <>
      <Confetti duration={3000} />
      <div
        className="fixed inset-0 z-[70] flex items-center justify-center p-6"
        style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
        onClick={onClose}
      >
        <div
          className="card p-8 max-w-sm w-full text-center animate-bounce-in"
          onClick={(e) => e.stopPropagation()}
        >
          <p className="text-sm font-semibold mb-4" style={{ color: 'var(--color-ink-muted)' }}>
            ✨ Новый ранг!
          </p>

          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: ri.bg }}
          >
            <ri.Icon size={40} color={ri.color} />
          </div>

          <h2
            className="text-2xl font-extrabold mb-2"
            style={{ color: ri.color }}
          >
            {rank.name}
          </h2>

          <p className="text-sm mb-6" style={{ color: 'var(--color-ink-muted)' }}>
            {isMax
              ? 'Ты достигла вершины! 🎉'
              : `${points} ${pluralBall(points)} — продолжай в том же духе!`}
          </p>

          {nextRank && (
            <div className="mb-6">
              <div className="h-2.5 rounded-full overflow-hidden mx-auto max-w-[200px]" style={{ background: 'var(--color-border)' }}>
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${Math.round(((points - rank.min) / (nextRank.min - rank.min)) * 100)}%`,
                    background: ri.color,
                  }}
                />
              </div>
              <p className="text-xs mt-2" style={{ color: 'var(--color-ink-faint)' }}>
                Следующий: «{nextRank.name}» — {nextRank.min} {pluralBall(nextRank.min)}
              </p>
            </div>
          )}

          <button
            onClick={onClose}
            className="btn-primary w-full text-lg"
          >
            {isMax ? 'Ура! 🎉' : 'Круто! →'}
          </button>
        </div>
      </div>
    </>
  );
}
