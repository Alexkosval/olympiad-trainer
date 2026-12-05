#!/usr/bin/env node
// Валидатор уроков «Олимпиадной мастерской».
//
// Проверяет каждый src/data/lessons/lesson*.json:
//   - обязательные поля урока, задач и квиза;
//   - что правильный ответ каждой задачи действительно принимается проверкой сайта
//     (checkAnswer.js для input, логика TaskView.jsx для choice);
//   - что maxPoints совпадает с формулой начисления баллов;
//   - что урок есть в weeks.json и неделя/класс совпадают.
//
// Запуск:
//   node scripts/validate-lessons.mjs             отчёт по всем урокам
//   node scripts/validate-lessons.mjs 24 106      только указанные уроки (по id)
//   node scripts/validate-lessons.mjs --fix       пересчитать maxPoints в файлах
//   node scripts/validate-lessons.mjs --json      отчёт в JSON (для агентов)
//
// Код выхода: 0 — ошибок нет, 1 — есть ошибки (предупреждения не влияют).

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkAnswer } from '../src/utils/checkAnswer.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LESSONS_DIR = join(ROOT, 'src/data/lessons');
const WEEKS_FILE = join(ROOT, 'src/data/weeks.json');

// Баллы сверх задач — должны совпадать с кодом сайта:
//   теория: useProgress.js markTheoryRead (pts = 2)
//   квиз:   useProgress.js calcQuizPoints (максимум 3)
//   бонус:  Lesson.jsx handleAllTasksDone (3 за все задачи верно)
export const POINTS = { theory: 2, quizMax: 3, allTasksBonus: 3 };

const TASK_TYPES = ['input', 'choice', 'proof'];
const LEVELS = ['A', 'B', 'C'];
const GRADES = [4, 6];

export function expectedMaxPoints(lesson) {
  const taskPts = (lesson.tasks || []).reduce((s, t) => s + (Number(t.points) || 0), 0);
  const hasQuiz = Array.isArray(lesson.quiz) && lesson.quiz.length > 0;
  return taskPts + POINTS.theory + (hasQuiz ? POINTS.quizMax : 0) + POINTS.allTasksBonus;
}

// Повторяет TaskView.jsx: какой вариант сайт считает правильным в задаче с выбором.
function resolveChoiceIndex(task) {
  const n = task.options?.length || 0;
  if (task.correct != null) return task.correct;
  const textIdx = task.options?.indexOf(task.answer) ?? -1;
  if (textIdx >= 0) return textIdx;
  const parsed = parseInt(task.answer, 10);
  return !isNaN(parsed) && parsed >= 0 && parsed < n ? parsed : -1;
}

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

export function validateLesson(lesson, ctx = {}) {
  const errors = [];
  const warnings = [];
  const err = (where, msg) => errors.push({ where, msg });
  const warn = (where, msg) => warnings.push({ where, msg });

  // --- Поля урока ---
  if (!Number.isInteger(lesson.id)) err('урок', '`id` должен быть целым числом');
  if (!isNonEmptyString(lesson.title)) err('урок', 'нет `title`');
  if (!Number.isInteger(lesson.week)) err('урок', '`week` должен быть целым числом');
  if (lesson.grade != null && !GRADES.includes(lesson.grade)) err('урок', `\`grade\` = ${lesson.grade}, допустимо: ${GRADES.join(', ')}`);
  if (!isNonEmptyString(lesson.theory)) err('урок', 'нет `theory`');
  if (!isNonEmptyString(lesson.motivation)) warn('урок', 'нет `motivation`');
  if (!Array.isArray(lesson.tasks) || lesson.tasks.length === 0) err('урок', 'нет задач (`tasks`)');

  // --- Задачи ---
  const seenTaskIds = new Set();
  (lesson.tasks || []).forEach((t, i) => {
    const where = `задача ${t.id ?? `#${i + 1}`}`;

    if (!isNonEmptyString(t.id)) err(where, 'нет `id`');
    else {
      if (seenTaskIds.has(t.id)) err(where, 'повторяющийся `id`');
      seenTaskIds.add(t.id);
      if (Number.isInteger(lesson.id) && !t.id.startsWith(`${lesson.id}.`) && !t.id.startsWith(`${lesson.id}-`)) warn(where, `\`id\` не начинается с "${lesson.id}."`);
    }
    if (!TASK_TYPES.includes(t.type)) err(where, `\`type\` = ${JSON.stringify(t.type)}, допустимо: ${TASK_TYPES.join(', ')}`);
    if (!isNonEmptyString(t.text)) err(where, 'нет `text`');
    if (!Number.isInteger(t.points) || t.points <= 0) err(where, '`points` должен быть целым числом > 0');
    if (t.level != null && !LEVELS.includes(t.level)) warn(where, `\`level\` = ${JSON.stringify(t.level)}, ожидается ${LEVELS.join('/')}`);
    if (!isNonEmptyString(t.solution)) warn(where, 'нет `solution` — ученик не увидит разбор');

    if (t.type === 'input') {
      if (Array.isArray(t.answer)) {
        if (t.answer.length === 0) err(where, '`answer` — пустой массив');
        if (t.answerCount != null && t.answerCount !== t.answer.length) err(where, `\`answerCount\` = ${t.answerCount}, а ответов в \`answer\` ${t.answer.length}`);
        if (t.answerLabels != null && (!Array.isArray(t.answerLabels) || t.answerLabels.length !== t.answer.length)) err(where, '`answerLabels` не совпадает по длине с `answer`');
        if (t.answer.length > 0 && checkAnswer([...t.answer], t.answer) !== true) err(where, 'проверка сайта не принимает собственный `answer`');
      } else if (!isNonEmptyString(t.answer)) {
        err(where, 'у задачи с вводом нет `answer`');
      } else if (checkAnswer(t.answer, t.answer) !== true) {
        err(where, `проверка сайта не принимает собственный \`answer\` (${JSON.stringify(t.answer)})`);
      }
    }

    if (t.type === 'choice') {
      const n = Array.isArray(t.options) ? t.options.length : 0;
      if (n < 2) err(where, 'у задачи с выбором меньше 2 вариантов в `options`');
      else if (new Set(t.options).size !== n) warn(where, 'в `options` есть одинаковые варианты');
      if (t.correct != null && !(Number.isInteger(t.correct) && t.correct >= 0 && t.correct < n)) {
        err(where, `\`correct\` = ${t.correct} вне диапазона 0..${n - 1}`);
      } else if (n >= 2) {
        const idx = resolveChoiceIndex(t);
        if (idx < 0) err(where, `сайт не может определить правильный вариант: \`answer\` = ${JSON.stringify(t.answer)}`);
        else if (t.correct == null && /^\d+$/.test(String(t.answer ?? '')) && t.options.includes(String(t.answer)) && t.options.indexOf(String(t.answer)) !== parseInt(t.answer, 10)) {
          warn(where, `двусмысленный \`answer\` = "${t.answer}": это и текст варианта №${t.options.indexOf(String(t.answer))}, и номер варианта. Сайт засчитает "${t.options[idx]}". Лучше указать \`correct\``);
        }
      }
    }

    if (t.type === 'proof' && t.answer != null) warn(where, 'у задачи-доказательства задан `answer` — сайт его игнорирует');
  });

  // --- Квиз ---
  if (!Array.isArray(lesson.quiz) || lesson.quiz.length === 0) warn('квиз', 'в уроке нет квиза');
  (lesson.quiz || []).forEach((q, i) => {
    const where = `квиз, вопрос ${i + 1}`;
    const n = Array.isArray(q.options) ? q.options.length : 0;
    if (!isNonEmptyString(q.question)) err(where, 'нет `question`');
    if (n < 2) err(where, 'меньше 2 вариантов в `options`');
    if (!(Number.isInteger(q.correct) && q.correct >= 0 && q.correct < n)) err(where, `\`correct\` = ${JSON.stringify(q.correct)} вне диапазона 0..${n - 1}`);
    if (!isNonEmptyString(q.explanation)) warn(where, 'нет `explanation`');
  });

  // --- Баллы ---
  const expected = expectedMaxPoints(lesson);
  if (lesson.maxPoints !== expected) {
    const taskPts = (lesson.tasks || []).reduce((s, t) => s + (Number(t.points) || 0), 0);
    const hasQuiz = Array.isArray(lesson.quiz) && lesson.quiz.length > 0;
    err('баллы', `\`maxPoints\` = ${lesson.maxPoints}, по формуле ${expected} (задачи ${taskPts} + теория ${POINTS.theory}${hasQuiz ? ` + квиз ${POINTS.quizMax}` : ''} + бонус ${POINTS.allTasksBonus})`);
  }

  // --- Программа (weeks.json) ---
  if (ctx.weeks && Number.isInteger(lesson.id)) {
    const entry = ctx.weeks.find((w) => (w.lessons || []).includes(lesson.id));
    const grade = lesson.grade ?? 6;
    if (!entry) err('программа', 'урока нет ни в одной неделе `weeks.json` — ученик его не увидит');
    else {
      // Сейчас программу строит weeks.json, поле week в уроке сайт не читает (getLessonsByWeek не вызывается)
      if (entry.number !== lesson.week) warn('программа', `в уроке \`week\` = ${lesson.week}, а в weeks.json он в неделе ${entry.number} (сайт берёт неделю из weeks.json)`);
      if ((entry.grade ?? 6) !== grade) err('программа', `класс урока ${grade}, а неделя в weeks.json для ${entry.grade ?? 6} класса`);
    }
  }

  return { errors, warnings, expectedMaxPoints: expected };
}

// Меняет только число maxPoints, не трогая остальное форматирование файла.
function fixMaxPoints(path, value) {
  const src = readFileSync(path, 'utf8');
  const out = src.replace(/("maxPoints"\s*:\s*)-?\d+/, `$1${value}`);
  if (out !== src) writeFileSync(path, out);
  return out !== src;
}

function main() {
  const args = process.argv.slice(2);
  const fix = args.includes('--fix');
  const asJson = args.includes('--json');
  const onlyIds = new Set(args.filter((a) => /^\d+$/.test(a)).map(Number));

  const weeks = JSON.parse(readFileSync(WEEKS_FILE, 'utf8'));
  const files = readdirSync(LESSONS_DIR).filter((f) => /^lesson\d+\.json$/.test(f)).sort((a, b) => parseInt(a.slice(6)) - parseInt(b.slice(6)));

  const results = [];
  const idToFiles = new Map();

  for (const file of files) {
    const path = join(LESSONS_DIR, file);
    let lesson;
    try {
      lesson = JSON.parse(readFileSync(path, 'utf8'));
    } catch (e) {
      results.push({ file, id: null, errors: [{ where: 'файл', msg: `невалидный JSON: ${e.message}` }], warnings: [], fixed: false });
      continue;
    }
    if (Number.isInteger(lesson.id)) idToFiles.set(lesson.id, [...(idToFiles.get(lesson.id) || []), file]);
    if (onlyIds.size && !onlyIds.has(lesson.id)) continue;

    const r = validateLesson(lesson, { weeks });
    let fixed = false;
    if (fix && lesson.maxPoints !== r.expectedMaxPoints) {
      fixed = fixMaxPoints(path, r.expectedMaxPoints);
      if (fixed) r.errors = r.errors.filter((e) => e.where !== 'баллы');
    }
    if (Number.isInteger(lesson.id) && file !== `lesson${String(lesson.id).padStart(2, '0')}.json`) {
      r.warnings.push({ where: 'файл', msg: `имя файла не соответствует id ${lesson.id}` });
    }
    results.push({ file, id: lesson.id, title: lesson.title, grade: lesson.grade ?? 6, ...r, fixed, oldMaxPoints: lesson.maxPoints });
  }

  for (const [id, fs] of idToFiles) {
    if (fs.length > 1) {
      const r = results.find((x) => x.id === id);
      if (r) r.errors.push({ where: 'файл', msg: `id ${id} повторяется в файлах: ${fs.join(', ')}` });
    }
  }

  const totalErrors = results.reduce((s, r) => s + r.errors.length, 0);
  const totalWarnings = results.reduce((s, r) => s + r.warnings.length, 0);
  const fixedCount = results.filter((r) => r.fixed).length;

  if (asJson) {
    console.log(JSON.stringify({ lessons: results.length, errors: totalErrors, warnings: totalWarnings, fixed: fixedCount, results: results.filter((r) => r.errors.length || r.warnings.length || r.fixed) }, null, 2));
  } else {
    for (const r of results) {
      if (!r.errors.length && !r.warnings.length && !r.fixed) continue;
      console.log(`\n${r.file}  ${r.title ? `«${r.title}»` : ''}  (${r.grade} класс)`);
      if (r.fixed) console.log(`  ✔ исправлено: maxPoints ${r.oldMaxPoints} → ${r.expectedMaxPoints}`);
      for (const e of r.errors) console.log(`  ✖ [${e.where}] ${e.msg}`);
      for (const w of r.warnings) console.log(`  ⚠ [${w.where}] ${w.msg}`);
    }
    const okCount = results.filter((r) => !r.errors.length).length;
    console.log(`\nПроверено уроков: ${results.length}. Без ошибок: ${okCount}. Ошибок: ${totalErrors}. Предупреждений: ${totalWarnings}.${fix ? ` Исправлено maxPoints: ${fixedCount}.` : ''}`);
    if (!fix && results.some((r) => r.errors.some((e) => e.where === 'баллы'))) console.log('Пересчитать maxPoints автоматически: node scripts/validate-lessons.mjs --fix');
  }

  process.exit(totalErrors > 0 ? 1 : 0);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
