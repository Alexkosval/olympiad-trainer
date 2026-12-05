import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Trophy, ThumbsUp, Flame, PenLine, Check, X as XIcon } from 'lucide-react';
import { getOlympiad } from '../utils/olympiadLoader';

function checkAnswer(userAnswer, accepted) {
  if (!userAnswer || !userAnswer.trim()) return false;
  const norm = (s) => s.replace(/\s+/g, '').toLowerCase();
  const user = norm(userAnswer);
  return accepted.some((a) => norm(a) === user);
}

function checkMultiFields(fieldAnswers, fields) {
  const fieldResults = fields.map((field, i) => {
    const userVal = fieldAnswers?.[i] || '';
    const correct = checkAnswer(userVal, field.answer);
    return { label: field.label, correct, userAnswer: userVal.trim(), correctAnswer: field.answer[0] };
  });
  const allCorrect = fieldResults.every((f) => f.correct);
  return { allCorrect, fieldResults };
}

export default function OlympiadSolve({ progress, saveOlympiadResult }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const olympiad = getOlympiad(id);

  const [answers, setAnswers] = useState({});
  const [multiAnswers, setMultiAnswers] = useState({});
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState(null);

  if (!olympiad) {
    return (
      <div className="text-center py-12">
        <p className="mb-4" style={{ color: 'var(--color-ink-muted)' }}>Олимпиада не найдена</p>
        <Link to="/olympiads" style={{ color: '#F97316' }}>← Назад</Link>
      </div>
    );
  }

  const existingResult = progress.olympiads?.[olympiad.id];

  const handleChange = (taskId, value) => {
    setAnswers((prev) => ({ ...prev, [taskId]: value }));
  };

  const handleMultiChange = (taskId, fieldIndex, value) => {
    setMultiAnswers((prev) => {
      const arr = [...(prev[taskId] || [])];
      arr[fieldIndex] = value;
      return { ...prev, [taskId]: arr };
    });
  };

  const handleCheck = () => {
    const taskResults = olympiad.tasks.map((task) => {
      if (task.type === 'proof') {
        return { id: task.id, correct: true, proof: true };
      }
      if (task.type === 'multi-input') {
        const { allCorrect, fieldResults } = checkMultiFields(multiAnswers[task.id], task.fields);
        return { id: task.id, correct: allCorrect, multi: true, fieldResults };
      }
      const userAnswer = answers[task.id] || '';
      const correct = checkAnswer(userAnswer, task.answer);
      return {
        id: task.id,
        correct,
        userAnswer: userAnswer.trim(),
        correctAnswer: task.answer[0],
      };
    });

    const score = taskResults.filter((r) => r.correct).length;
    const total = olympiad.tasks.length;

    setResults(taskResults);
    setChecked(true);

    const prevBest = existingResult?.score || 0;
    if (score >= prevBest) {
      saveOlympiadResult(olympiad.id, score, total);
    }
  };

  const handleRetry = () => {
    setAnswers({});
    setMultiAnswers({});
    setChecked(false);
    setResults(null);
    window.scrollTo(0, 0);
  };

  // === Results screen ===
  if (checked && results) {
    const score = results.filter((r) => r.correct).length;
    const total = olympiad.tasks.length;

    return (
      <div>
        <Link
          to="/olympiads"
          className="text-sm mb-4 inline-block transition-colors duration-200"
          style={{ color: 'var(--color-ink-faint)' }}
        >
          ← К списку олимпиад
        </Link>

        <div className="text-center mb-6">
          <div className="text-5xl mb-3">{score === total ? <Trophy size={28} color="#F97316" /> : score >= total / 2 ? <ThumbsUp size={28} color="#10B981" /> : <Flame size={28} color="#8B5CF6" />}</div>
          <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--color-ink)' }}>
            {olympiad.title}
          </h1>
          <p className="text-lg" style={{ color: 'var(--color-ink-muted)' }}>
            Результат: <span className="font-bold" style={{ color: '#F97316' }}>{score}</span> из {total}
          </p>
        </div>

        <div className="space-y-3 ">
          {olympiad.tasks.map((task, i) => {
            const r = results[i];
            return (
              <div
                key={task.id}
                className="card p-4"
                style={{
                  background: r.correct ? '#ECFDF5' : '#FEF2F2',
                }}
              >
                <div className="flex items-start gap-3">
                  <span
                    className="mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
                    style={{
                      background: r.correct ? '#ECFDF5' : '#FEE2E2',
                      color: r.correct ? '#10B981' : '#EF4444',
                    }}
                  >
                    {r.correct ? <Check size={14} strokeWidth={3} /> : <XIcon size={14} strokeWidth={3} />}
                  </span>
                  <div className="flex-1">
                    <div className="font-semibold mb-1" style={{ color: 'var(--color-ink)' }}>
                      Задача {task.id}
                      <span className="text-xs ml-2" style={{ color: 'var(--color-ink-faint)' }}>
                        {task.topic}
                      </span>
                    </div>
                    {r.proof ? (
                      <p className="text-sm" style={{ color: '#059669' }}>
                        Доказательство — проверь с родителем
                      </p>
                    ) : r.multi ? (
                      <div className="text-sm space-y-1">
                        {r.fieldResults.map((fr, fi) => (
                          <div key={fi} style={{ color: fr.correct ? '#059669' : '#DC2626' }}>
                            <span className="font-medium">{fr.label}</span>{' '}
                            {fr.correct ? (
                              <span><Check size={14} strokeWidth={3} className="inline" /> {fr.userAnswer}</span>
                            ) : (
                              <span>
                                {fr.userAnswer ? fr.userAnswer : '—'} → правильно: {fr.correctAnswer}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : r.correct ? (
                      <p className="text-sm" style={{ color: '#059669' }}>Верно!</p>
                    ) : (
                      <div className="text-sm">
                        {r.userAnswer ? (
                          <p className="mb-1" style={{ color: '#DC2626' }}>
                            Твой ответ: {r.userAnswer}
                          </p>
                        ) : (
                          <p className="mb-1" style={{ color: '#F87171' }}>Нет ответа</p>
                        )}
                        <p style={{ color: 'var(--color-ink-muted)' }}>
                          Правильный ответ: {r.correctAnswer}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex gap-3 justify-center mt-8 mb-4">
          <button onClick={handleRetry} className="btn-secondary">
            Попробовать ещё раз
          </button>
          <button onClick={() => navigate('/olympiads')} className="btn-primary">
            К списку олимпиад
          </button>
        </div>
      </div>
    );
  }

  // === Solve screen ===
  return (
    <div>
      <Link
        to="/olympiads"
        className="text-sm mb-4 inline-block transition-colors duration-200"
        style={{ color: 'var(--color-ink-faint)' }}
      >
        ← К списку олимпиад
      </Link>

      <h1 className="text-xl font-bold mb-1" style={{ color: 'var(--color-ink)' }}>
        {olympiad.title}
      </h1>
      <p className="text-sm mb-6" style={{ color: 'var(--color-ink-faint)' }}>
        {olympiad.source} · {olympiad.tasks.length} задач
      </p>

      {existingResult && (
        <div
          className="card p-3.5 mb-6 text-sm"
          style={{ background: '#EFF6FF', color: '#1D4ED8' }}
        >
          Лучший результат: {existingResult.score}/{existingResult.total}. Можешь попробовать улучшить!
        </div>
      )}

      <div className="space-y-5 ">
        {olympiad.tasks.map((task) => (
          <div key={task.id} className="card p-5">
            <div className="flex items-center gap-2.5 mb-3">
              <span
                className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                style={{ background: '#FB923C' }}
              >
                {task.id}
              </span>
              <span className="text-xs" style={{ color: 'var(--color-ink-faint)' }}>
                {task.topic}
              </span>
            </div>

            <p
              className="mb-4 whitespace-pre-line leading-relaxed"
              style={{ color: 'var(--color-ink)' }}
            >
              {task.text}
            </p>

            {task.type === 'proof' ? (
              <div
                className="card px-4 py-3 text-sm"
                style={{ background: '#FFF7ED', color: '#C2410C' }}
              >
                <PenLine size={14} color="#F97316" /> Запиши решение на бумаге и покажи родителю
              </div>
            ) : task.type === 'multi-input' ? (
              <div className="space-y-2.5">
                {task.fields.map((field, fi) => (
                  <div key={fi} className="flex items-center gap-3">
                    <label
                      className="text-sm font-medium min-w-[140px]"
                      style={{ color: 'var(--color-ink-muted)' }}
                    >
                      {field.label}
                    </label>
                    <input
                      type="text"
                      value={multiAnswers[task.id]?.[fi] || ''}
                      onChange={(e) => handleMultiChange(task.id, fi, e.target.value)}
                      placeholder="..."
                      className="flex-1 px-4 py-2.5 rounded-xl text-sm focus:outline-none transition-all duration-200"
                      style={{
                        background: 'var(--color-canvas)',
                        border: '2px solid #E2E8F0',
                        color: 'var(--color-ink)',
                      }}
                      onFocus={(e) => { e.target.style.borderColor = '#FB923C'; e.target.style.boxShadow = '0 0 0 3px rgba(249,115,22,0.12)'; }}
                      onBlur={(e) => { e.target.style.borderColor = '#E2E8F0'; e.target.style.boxShadow = 'none'; }}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <input
                type="text"
                value={answers[task.id] || ''}
                onChange={(e) => handleChange(task.id, e.target.value)}
                placeholder="Твой ответ..."
                className="w-full px-4 py-3.5 rounded-xl text-sm focus:outline-none transition-all duration-200"
                style={{
                  background: 'var(--color-canvas)',
                  border: '2px solid #E2E8F0',
                  color: 'var(--color-ink)',
                }}
                onFocus={(e) => { e.target.style.borderColor = '#FB923C'; e.target.style.boxShadow = '0 0 0 3px rgba(249,115,22,0.12)'; }}
                onBlur={(e) => { e.target.style.borderColor = '#E2E8F0'; e.target.style.boxShadow = 'none'; }}
              />
            )}
          </div>
        ))}
      </div>

      <div className="mt-8 mb-4 text-center">
        <button onClick={handleCheck} className="btn-primary text-lg px-10 py-3.5">
          Проверить все ответы
        </button>
      </div>
    </div>
  );
}
