import { useState } from 'react';
import { Rocket, Check, X as XIcon, ChevronRight, Sparkles, BookOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import Confetti from './Confetti';
import quizData from '../data/onboarding-quiz.json';
import { getAllLessons } from '../utils/lessonLoader';
import ranksData from '../data/ranks.json';

const mdPlugins = { remarkPlugins: [remarkGfm, remarkMath], rehypePlugins: [rehypeKatex] };

function getResult(score, total) {
  if (score === total) return { title: 'Знаток', points: 10, message: 'Впечатляет! У тебя отличная база, давай углубимся' };
  if (score >= total * 0.75) return { title: 'Продвинутый', points: 7, message: 'Хорошее начало! Вместе разберёмся в олимпиадных задачах' };
  if (score >= 1) return { title: 'Исследователь', points: 5, message: 'Все великие математики когда-то начинали. Поехали!' };
  return { title: 'Новичок', points: 3, message: 'Все великие математики когда-то начинали. Поехали!' };
}

export default function Onboarding({ name, grade, onComplete }) {
  const navigate = useNavigate();
  const [step, setStep] = useState('welcome'); // welcome | quiz | result | goal
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);

  const quiz = quizData[String(grade)] || quizData['4'];
  const q = quiz[currentQ];
  const isCorrect = selected === q?.correct;
  const result = getResult(score, quiz.length);

  // === Welcome ===
  if (step === 'welcome') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div
          className="w-20 h-20 rounded-2xl flex items-center justify-center mb-6 animate-bounce-in"
          style={{ background: 'var(--color-cta-bg)' }}
        >
          <Rocket size={40} color="var(--color-cta)" />
        </div>
        <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-ink)' }}>
          {name}, добро пожаловать!
        </h1>
        <p className="mb-8 text-base" style={{ color: 'var(--color-ink-muted)' }}>
          Давай узнаем, на что ты способен
        </p>
        <button
          onClick={() => setStep('quiz')}
          className="btn-primary text-lg py-3.5 px-10"
        >
          Начать разминку
        </button>
      </div>
    );
  }

  // === Quiz ===
  if (step === 'quiz') {
    const handleCheck = () => {
      if (selected === null) return;
      setChecked(true);
      if (isCorrect) setScore((s) => s + 1);
    };

    const handleNext = () => {
      if (currentQ + 1 >= quiz.length) {
        setStep('result');
      } else {
        setCurrentQ((c) => c + 1);
        setSelected(null);
        setChecked(false);
      }
    };

    const handleSkip = () => {
      handleNext();
    };

    return (
      <div className="max-w-xl mx-auto">
        {/* Progress */}
        <div className="flex items-center justify-between mb-6">
          <span className="text-sm" style={{ color: 'var(--color-ink-faint)' }}>
            Вопрос {currentQ + 1} из {quiz.length}
          </span>
          <span
            className="text-xs font-medium px-2 py-0.5 rounded-full"
            style={{ background: 'var(--color-brand-bg)', color: 'var(--color-brand)' }}
          >
            {q.topic}
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-1.5 rounded-full overflow-hidden mb-6" style={{ background: 'var(--color-border-light)' }}>
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${((currentQ + (checked ? 1 : 0)) / quiz.length) * 100}%`, background: 'var(--color-cta)' }}
          />
        </div>

        {/* Question */}
        <div className="text-lg font-semibold mb-6 prose prose-slate max-w-none" style={{ color: 'var(--color-ink)' }}>
          <ReactMarkdown {...mdPlugins}>{q.question}</ReactMarkdown>
        </div>

        {/* Options */}
        <div className="space-y-3 mb-6">
          {q.options.map((opt, i) => {
            let bg = 'var(--color-surface)';
            let border = 'var(--color-border)';

            if (checked && i === q.correct) {
              bg = 'var(--color-success-bg)'; border = 'var(--color-success)';
            } else if (checked && i === selected && !isCorrect) {
              bg = 'var(--color-error-bg)'; border = 'var(--color-error)';
            } else if (!checked && i === selected) {
              bg = 'var(--color-cta-bg)'; border = 'var(--color-cta-light)';
            }

            return (
              <button
                key={i}
                onClick={() => !checked && setSelected(i)}
                disabled={checked}
                className="w-full text-left p-4 rounded-xl transition-all duration-200"
                style={{ background: bg, border: `2px solid ${border}`, cursor: checked ? 'default' : 'pointer' }}
              >
                <span style={{ color: 'var(--color-ink)' }}>{opt}</span>
              </button>
            );
          })}
        </div>

        {/* Feedback */}
        {checked && (
          <div
            className={`p-4 rounded-xl mb-4 ${isCorrect ? 'animate-bounce-in' : 'animate-shake'}`}
            style={{
              background: isCorrect ? 'var(--color-success-bg)' : 'var(--color-error-bg)',
              color: isCorrect ? 'var(--color-success-text)' : 'var(--color-error-text)',
            }}
          >
            <span className="font-semibold flex items-center gap-1.5">
              {isCorrect ? <><Check size={16} strokeWidth={3} /> Верно!</> : <><XIcon size={16} strokeWidth={3} /> Неверно</>}
            </span>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between">
          {!checked && (
            <button onClick={handleSkip} className="text-sm" style={{ color: 'var(--color-ink-faint)' }}>
              Пропустить
            </button>
          )}
          <div className="ml-auto">
            {!checked ? (
              <button
                onClick={handleCheck}
                disabled={selected === null}
                className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Проверить
              </button>
            ) : (
              <button onClick={handleNext} className="btn-primary">
                {currentQ + 1 >= quiz.length ? 'Результат' : 'Дальше'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // === Result ===
  if (step === 'result') {
    const handleContinue = () => {
      onComplete(score, quiz.length, result.points);
      setStep('goal');
    };

    const pts = result.points;
    const totalRanks = ranksData.length;

    let currentRankIdx = 0;
    for (let i = 0; i < totalRanks; i++) {
      if (pts >= ranksData[i].min) currentRankIdx = i;
    }
    const nextRankOnb = ranksData[currentRankIdx + 1] || null;
    const pointsToNext = nextRankOnb ? nextRankOnb.min - pts : 0;

    const nextThreshold = currentRankIdx < totalRanks - 1 ? ranksData[currentRankIdx + 1].min : ranksData[currentRankIdx].min;
    const currentThreshold = ranksData[currentRankIdx].min;
    const segmentProgress = nextThreshold > currentThreshold
      ? (pts - currentThreshold) / (nextThreshold - currentThreshold)
      : 1;
    const fillPct = ((currentRankIdx + segmentProgress) / (totalRanks - 1)) * 100;

    const SHORT_NAMES = { 'Математический рыцарь': 'Мат. рыцарь' };

    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        {score >= quiz.length * 0.75 && <Confetti />}
        <div
          className="w-20 h-20 rounded-2xl flex items-center justify-center mb-5 animate-bounce-in"
          style={{ background: 'var(--color-cta-bg)' }}
        >
          <Sparkles size={40} color="var(--color-cta)" />
        </div>
        <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-ink)' }}>
          {score} из {quiz.length}
        </h1>
        <div
          className="inline-block px-4 py-1.5 rounded-full text-sm font-bold mb-3"
          style={{ background: 'var(--color-reward-bg)', color: 'var(--color-reward)' }}
        >
          {result.title}
        </div>
        <p className="mb-2 text-sm" style={{ color: 'var(--color-ink-muted)' }}>
          +{result.points} стартовых баллов
        </p>
        <p className="mb-6 text-base max-w-xs" style={{ color: 'var(--color-ink-muted)' }}>
          {result.message}
        </p>

        {/* Rank scale */}
        <div
          className="w-full max-w-sm rounded-2xl p-5 mb-6"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border-light)' }}
        >
          <p className="text-sm font-semibold mb-5" style={{ color: 'var(--color-ink)' }}>
            Путь развития
          </p>

          <div className="relative" style={{ padding: '0 20px' }}>
            <div className="h-2 rounded-full w-full" style={{ background: 'var(--color-border-light)' }} />
            <div
              className="h-2 rounded-full absolute top-0 transition-all duration-700"
              style={{
                left: 20,
                width: `calc(${Math.min(fillPct, 100)}% - 40px)`,
                background: 'var(--color-brand)',
                minWidth: fillPct > 0 ? 8 : 0,
              }}
            />

            {ranksData.map((r, i) => {
              const pos = totalRanks > 1 ? (i / (totalRanks - 1)) * 100 : 0;
              const isActive = i <= currentRankIdx;
              const isCurrent = i === currentRankIdx;
              const shortName = SHORT_NAMES[r.name] || r.name;

              return (
                <div
                  key={r.name}
                  className="absolute flex flex-col items-center"
                  style={{ left: `${pos}%`, top: -12, transform: 'translateX(-50%)' }}
                >
                  <div
                    className={`flex items-center justify-center rounded-full transition-all duration-500${isCurrent ? ' animate-rank-pop' : ''}`}
                    style={{
                      width: isCurrent ? 40 : 26,
                      height: isCurrent ? 40 : 26,
                      background: isActive ? 'var(--color-brand-bg)' : 'var(--color-border-light)',
                      border: isCurrent
                        ? '2.5px solid var(--color-brand)'
                        : isActive
                          ? '2px solid rgba(99,102,241,0.25)'
                          : '2px dashed var(--color-ink-faint)',
                      opacity: isActive ? 1 : 0.4,
                      boxShadow: isCurrent ? '0 0 0 4px rgba(99,102,241,0.1)' : 'none',
                      fontSize: isCurrent ? 18 : 12,
                    }}
                  >
                    {r.icon}
                  </div>
                  <span
                    className="text-center mt-1.5 leading-snug"
                    style={{
                      fontSize: 10,
                      fontWeight: isCurrent ? 700 : 400,
                      color: isActive ? 'var(--color-brand)' : 'var(--color-ink-faint)',
                      width: 54,
                      opacity: isActive ? 1 : 0.5,
                    }}
                  >
                    {shortName}
                  </span>
                  <span
                    className="text-center leading-none"
                    style={{ fontSize: 9, color: 'var(--color-ink-faint)', opacity: isActive ? 0.7 : 0.35, marginTop: 1 }}
                  >
                    {r.min}
                  </span>
                </div>
              );
            })}
          </div>

          <div style={{ height: 68 }} />

          {nextRankOnb && (
            <p className="text-xs" style={{ color: 'var(--color-ink-muted)' }}>
              Ещё <span className="font-bold" style={{ color: 'var(--color-brand)' }}>{pointsToNext}</span>{' '}
              {pointsToNext === 1 ? 'балл' : pointsToNext < 5 ? 'балла' : 'баллов'} до «{nextRankOnb.name}»
            </p>
          )}
        </div>

        <button onClick={handleContinue} className="btn-primary text-lg py-3.5 px-10">
          Далее
        </button>
      </div>
    );
  }

  // === Goal ===
  const firstLesson = getAllLessons(grade)[0];

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5 animate-bounce-in"
        style={{ background: 'var(--color-brand-bg)' }}
      >
        <BookOpen size={32} color="var(--color-brand)" />
      </div>
      <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-ink)' }}>
        Твой план
      </h1>
      <p className="mb-6" style={{ color: 'var(--color-ink-muted)' }}>
        Пройди первый урок и заработай ещё баллы
      </p>

      {firstLesson && (
        <button
          onClick={() => navigate(`/lesson/${firstLesson.id}`)}
          className="card card-hover p-5 w-full max-w-sm text-left mb-4 flex items-center gap-3"
          style={{ border: '2px solid var(--color-cta-light)', background: 'var(--color-cta-bg)' }}
        >
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'var(--color-cta)', color: 'white' }}>
            <BookOpen size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium" style={{ color: 'var(--color-cta-text)' }}>Первый урок</p>
            <p className="font-bold truncate" style={{ color: 'var(--color-ink)' }}>{firstLesson.title}</p>
          </div>
          <ChevronRight size={20} color="var(--color-cta)" />
        </button>
      )}

      <button
        onClick={() => navigate('/')}
        className="text-sm"
        style={{ color: 'var(--color-ink-faint)' }}
      >
        Или выбери тему сам
      </button>
    </div>
  );
}
