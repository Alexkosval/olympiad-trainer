#!/usr/bin/env node
// Показывает задачи урока для проверки решателем.
//
//   node scripts/lesson-tasks.mjs 101 --blind                 условия и варианты, БЕЗ ответов
//   node scripts/lesson-tasks.mjs 101 --answers               ответы так, как их засчитывает сайт
//   node scripts/lesson-tasks.mjs 101 103 --tasks 101.3,103.4 --blind   только выбранные задачи
//   node scripts/lesson-tasks.mjs 101 --tasks quiz --blind     только квиз
//
// Без --tasks выводятся все задачи и квиз урока.
//
// Режим --blind нужен, чтобы решать задачу независимо, не подглядывая в ответ.

import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LESSONS_DIR = join(ROOT, 'src/data/lessons');

// Повторяет TaskView.jsx: какой вариант сайт считает правильным в задаче с выбором.
function resolveChoiceIndex(task) {
  const n = task.options?.length || 0;
  if (task.correct != null) return { idx: task.correct, how: 'поле correct' };
  const textIdx = task.options?.indexOf(task.answer) ?? -1;
  if (textIdx >= 0) return { idx: textIdx, how: `answer "${task.answer}" совпал с текстом варианта` };
  const parsed = parseInt(task.answer, 10);
  if (!isNaN(parsed) && parsed >= 0 && parsed < n) return { idx: parsed, how: `answer "${task.answer}" понят как номер варианта` };
  return { idx: -1, how: 'не удалось определить' };
}

function loadLessons() {
  const map = new Map();
  for (const f of readdirSync(LESSONS_DIR)) {
    if (!/^lesson\d+\.json$/.test(f)) continue;
    const d = JSON.parse(readFileSync(join(LESSONS_DIR, f), 'utf8'));
    map.set(d.id, d);
  }
  return map;
}

function main() {
  const args = process.argv.slice(2);
  const mode = args.includes('--answers') ? 'answers' : args.includes('--blind') ? 'blind' : null;
  if (!mode) {
    console.error('Укажи режим: --blind (без ответов) или --answers (ответы)');
    process.exit(2);
  }
  const tIdx = args.indexOf('--tasks');
  const onlyTasks = tIdx >= 0 ? new Set((args[tIdx + 1] || '').split(',').filter(Boolean)) : null;
  const ids = args.filter((a, i) => /^\d+$/.test(a) && args[i - 1] !== '--tasks').map(Number);
  if (!ids.length) {
    console.error('Укажи id урока, например: node scripts/lesson-tasks.mjs 101 --blind');
    process.exit(2);
  }

  const lessons = loadLessons();
  for (const id of ids) {
    const lesson = lessons.get(id);
    if (!lesson) {
      console.log(`\n# Урок ${id}: не найден`);
      continue;
    }
    console.log(`\n# Урок ${id} «${lesson.title}» (${lesson.grade ?? 6} класс)`);
    for (const t of lesson.tasks || []) {
      if (onlyTasks && !onlyTasks.has(t.id)) continue;
      console.log(`\n## Задача ${t.id} [${t.type}, уровень ${t.level ?? '?'}, ${t.points} б.]`);
      if (mode === 'blind') {
        console.log(t.text);
        if (t.type === 'choice') t.options.forEach((o, i) => console.log(`  вариант ${i}: ${o}`));
        if (t.type === 'input' && Array.isArray(t.answerLabels)) console.log(`  Нужно ввести: ${t.answerLabels.join(', ')}`);
        if (t.answerFormat) console.log(`  Формат ответа: ${t.answerFormat}`);
        if (t.type === 'proof') console.log('  (доказательство: ответа-числа нет, нужно рассуждение)');
      } else {
        if (t.type === 'choice') {
          const { idx, how } = resolveChoiceIndex(t);
          console.log(`Сайт засчитывает: вариант ${idx} — «${t.options?.[idx] ?? '???'}» (${how})`);
        } else if (t.type === 'input') {
          console.log(`Сайт засчитывает: ${JSON.stringify(t.answer)}`);
        } else {
          console.log('Доказательство: сайт показывает решение, ученик сам оценивает себя');
        }
        if (t.solution) console.log(`Разбор в уроке: ${t.solution}`);
        else console.log('Разбора в уроке нет');
      }
    }

    const quiz = Array.isArray(lesson.quiz) ? lesson.quiz : [];
    if (quiz.length && (!onlyTasks || onlyTasks.has('quiz'))) {
      console.log(`\n## Квиз (${quiz.length} вопр.)`);
      quiz.forEach((q, i) => {
        console.log(`\n### Вопрос квиза ${i + 1}`);
        if (mode === 'blind') {
          console.log(q.question);
          (q.options || []).forEach((o, j) => console.log(`  вариант ${j}: ${o}`));
        } else {
          console.log(`Сайт засчитывает: вариант ${q.correct} — «${q.options?.[q.correct] ?? '???'}»`);
          console.log(q.explanation ? `Объяснение в уроке: ${q.explanation}` : 'Объяснения в уроке нет');
        }
      });
    }
  }
}

main();
