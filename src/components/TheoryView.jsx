import { useState, useEffect, useRef, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import { Target, Lightbulb, CheckCircle } from 'lucide-react';

function classifySection(title) {
  if (/разобранный пример|пример\s*\d/i.test(title)) return 'example';
  if (/зачем|ключев|главн|важно|запомни|совет/i.test(title)) return 'keyidea';
  return 'theory';
}

function splitTheoryIntoSections(theory) {
  if (!theory) return [];

  const processed = theory.replace(/^\*\*([^*]+):\*\*\s*$/gm, '### $1');
  const hasH2 = /^## /m.test(processed);
  const cardBreakLevel = hasH2 ? 2 : 3;

  const lines = processed.split('\n');
  const sections = [];
  let current = null;

  for (const line of lines) {
    const headingMatch = line.match(/^(#{2,3})\s+(.+)/);

    if (headingMatch) {
      const level = headingMatch[1].length;
      const title = headingMatch[2].trim();

      if (level <= cardBreakLevel) {
        if (current) sections.push(current);
        current = { title, content: '', type: classifySection(title), level: 'heading' };
      } else {
        if (!current) {
          current = { title: '', content: '', type: 'intro', level: 'intro' };
        }
        current.content += `\n### ${title}\n\n`;
      }
    } else {
      if (!current) {
        current = { title: '', content: '', type: 'intro', level: 'intro' };
      }
      current.content += line + '\n';
    }
  }
  if (current) sections.push(current);

  const merged = [];
  for (const s of sections) {
    const prev = merged[merged.length - 1];
    if (prev && prev.type === 'example' && /^(решение|проверк)/i.test(s.title)) {
      prev.content += `\n### ${s.title}\n\n${s.content}`;
    } else {
      merged.push(s);
    }
  }

  for (const s of merged) {
    s.content = s.content.replace(/([^\n])\n(?=[^\n\s>|$#*-])/g, '$1\n\n');
  }

  return merged;
}

function SectionCard({ section, index }) {
  if (section.type === 'example') {
    return (
      <div className="my-6 card overflow-hidden" style={{ border: '2px solid var(--color-brand-bg-strong)' }}>
        <div
          className="flex items-center gap-3 px-5 py-3"
          style={{ background: 'var(--color-brand-bg)', borderBottom: '1px solid var(--color-brand-bg-strong)' }}
        >
          <span
            className="w-8 h-8 rounded-lg text-white flex items-center justify-center text-sm font-bold shrink-0"
            style={{ background: 'var(--color-brand-light)' }}
          >
            {index}
          </span>
          <h2 className="text-lg font-bold m-0" style={{ color: 'var(--color-brand-text)' }}>{section.title}</h2>
        </div>
        <div className="px-5 py-4 prose max-w-none prose-themed prose-example">
          <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
            {section.content}
          </ReactMarkdown>
        </div>
      </div>
    );
  }

  if (section.type === 'keyidea') {
    return (
      <div className="my-6 card overflow-hidden" style={{ border: '2px solid var(--color-reward-border)' }}>
        <div
          className="flex items-center gap-3 px-5 py-3"
          style={{ background: 'var(--color-reward-bg)', borderBottom: '1px solid var(--color-reward-border)' }}
        >
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--color-reward-bg)' }}>
            <Lightbulb size={18} color="var(--color-reward)" />
          </div>
          <h2 className="text-lg font-bold m-0" style={{ color: 'var(--color-reward-text)' }}>{section.title}</h2>
        </div>
        <div className="px-5 py-4 prose max-w-none prose-themed prose-keyidea">
          <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
            {section.content}
          </ReactMarkdown>
        </div>
      </div>
    );
  }

  if (section.type === 'intro') {
    return (
      <div className="mb-4 prose max-w-none prose-themed">
        <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
          {section.content}
        </ReactMarkdown>
      </div>
    );
  }

  // Regular theory section
  return (
    <div className="my-6 card overflow-hidden">
      <div
        className="flex items-center gap-3 px-5 py-3"
        style={{ background: 'var(--color-canvas)', borderBottom: '1px solid var(--color-border-light)' }}
      >
        <span
          className="w-2 h-6 rounded-full shrink-0"
          style={{ background: 'var(--color-cta-light)' }}
        />
        <h2 className="text-lg font-bold m-0" style={{ color: 'var(--color-ink)' }}>{section.title}</h2>
      </div>
      <div className="px-5 py-4 prose max-w-none prose-themed">
        <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
          {section.content}
        </ReactMarkdown>
      </div>
    </div>
  );
}

export default function TheoryView({ lesson, onNext }) {
  const [readProgress, setReadProgress] = useState(0);
  const [showSticky, setShowSticky] = useState(false);
  const containerRef = useRef(null);
  const bottomRef = useRef(null);

  const sections = useMemo(() => splitTheoryIntoSections(lesson.theory), [lesson.theory]);

  const toc = useMemo(() => {
    let exampleIdx = 0;
    return sections
      .filter((s) => s.title)
      .map((s) => {
        if (s.type === 'example') exampleIdx++;
        return {
          title: s.title,
          type: s.type,
          exampleIdx: s.type === 'example' ? exampleIdx : null,
          anchor: s.title.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-').replace(/-+$/, ''),
        };
      });
  }, [sections]);

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;
      const el = containerRef.current;
      const rect = el.getBoundingClientRect();
      const totalHeight = el.scrollHeight - window.innerHeight;
      const scrolled = -rect.top;
      const pct = Math.max(0, Math.min(100, (scrolled / totalHeight) * 100));
      setReadProgress(pct);
      setShowSticky(scrolled > 300 && pct < 95);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  let exampleCounter = 0;

  return (
    <div ref={containerRef}>
      {/* Reading progress bar */}
      <div className="fixed top-0 left-0 right-0 z-50 h-1" style={{ background: 'var(--color-border-light)' }}>
        <div
          className="h-full progress-shimmer transition-all duration-150"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      {/* Motivation card */}
      {lesson.motivation && (
        <div className="card p-6 mb-8" style={{ background: 'var(--color-cta-bg)' }}>
          <div className="flex items-start gap-4">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: 'var(--color-cta-bg)' }}>
              <Target size={18} color="var(--color-cta)" />
            </div>
            <div>
              <div
                className="text-xs font-semibold mb-1"
                style={{ color: 'var(--color-cta-hover)' }}
              >
                Цель занятия
              </div>
              <p
                className="text-base font-medium leading-relaxed m-0"
                style={{ color: 'var(--color-ink)' }}
              >
                {lesson.motivation}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Table of contents */}
      {toc.length > 2 && (
        <div className="card p-5 mb-8" style={{ background: 'var(--color-canvas)' }}>
          <h3
            className="text-sm font-bold mb-3"
            style={{ color: 'var(--color-ink-faint)' }}
          >
            Содержание
          </h3>
          <nav className="space-y-1.5">
            {toc.map((item, i) => (
              <a
                key={i}
                href={`#section-${item.anchor}`}
                className="flex items-center gap-2 text-sm no-underline rounded-lg px-3 py-1.5 transition-all duration-200"
                style={{ color: item.type === 'example' ? 'var(--color-brand-dark)' : 'var(--color-ink-muted)' }}
              >
                {item.type === 'example' ? (
                  <span
                    className="w-5 h-5 rounded flex items-center justify-center text-xs font-bold shrink-0 text-white"
                    style={{ background: 'var(--color-brand-light)' }}
                  >
                    {item.exampleIdx}
                  </span>
                ) : item.type === 'keyidea' ? (
                  <div className="w-5 h-5 rounded inline-flex items-center justify-center shrink-0" style={{ background: 'var(--color-reward-bg)' }}>
                    <Lightbulb size={12} color="var(--color-reward)" />
                  </div>
                ) : (
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ background: 'var(--color-cta-light)' }}
                  />
                )}
                <span>{item.title}</span>
              </a>
            ))}
          </nav>
        </div>
      )}

      {/* Sections */}
      {sections.map((section, i) => {
        if (section.type === 'example') exampleCounter++;
        const anchor = section.title
          ? section.title.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-').replace(/-+$/, '')
          : `section-${i}`;
        return (
          <div key={i} id={`section-${anchor}`}>
            <SectionCard
              section={section}
              index={section.type === 'example' ? exampleCounter : i + 1}
            />
          </div>
        );
      })}

      {/* Bottom CTA */}
      <div ref={bottomRef} className="mt-10 mb-4">
        <div
          className="card p-6 text-center"
          style={{ background: 'var(--color-success-bg)' }}
        >
          <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-2" style={{ background: 'var(--color-success-bg)' }}>
            <CheckCircle size={24} color="var(--color-success)" />
          </div>
          <h3 className="text-lg font-bold mb-1" style={{ color: 'var(--color-success-text)' }}>
            Теория изучена!
          </h3>
          <p className="text-sm mb-4" style={{ color: 'var(--color-success-text-light)' }}>
            Проверь, насколько хорошо ты разобралась в материале
          </p>
          <button onClick={onNext} className="btn-primary text-lg">
            Перейти к тесту
          </button>
        </div>
      </div>

      {/* Sticky button */}
      {showSticky && (
        <div className="fixed bottom-6 right-6 z-40">
          <button
            onClick={onNext}
            className="px-5 py-3 rounded-full font-medium flex items-center gap-2 transition-all duration-200 text-white"
            style={{
              background: 'var(--color-cta)',
              boxShadow: '0 4px 12px rgba(249,115,22,0.25)',
            }}
          >
            Тест
          </button>
        </div>
      )}
    </div>
  );
}
