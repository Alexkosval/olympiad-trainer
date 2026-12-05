# Олимпиадная мастерская (olympiad-trainer)

Тренажёр олимпиадной математики для школьников 4 и 6 классов: уроки с теорией, задачами и квизами, архив олимпиад (ВсОШ, «Ломоносов»), прогресс, ранги и бейджи.

- Прод: https://olympiad-trainer-eight.vercel.app/
- Репозиторий: https://github.com/Alexkosval/olympiad-trainer
- Аудитория — дети 10–12 лет. Тексты для учеников: на «ты», дружелюбно, без сложных терминов без объяснения.

## Стек

- React 19 + Vite 8, React Router 7, Tailwind CSS 4 (токены в `@theme` в `src/index.css`)
- Markdown + KaTeX для теории и решений (`react-markdown`, `remark-math`, `rehype-katex`)
- Supabase: Auth + Postgres (таблица `users`)
- Vercel: статика + serverless-функции в `api/`, cron в `vercel.json`
- Линтер: oxlint. TypeScript и тестов нет.

## Команды

```bash
npm run dev       # локальный сервер Vite
npm run build     # сборка в dist/
npm run lint      # oxlint
npm run validate  # валидатор уроков (scripts/validate-lessons.mjs; --fix пересчитает maxPoints, --json для агентов)
vercel env pull   # подтянуть переменные окружения для api/ локально
```

Деплой: push в `main` → Vercel собирает и выкладывает автоматически.

## Структура

```
src/
  pages/        страницы (Home, LearnPage, Lesson, OlympiadsPage, OlympiadSolve, StatsPage, CalendarPage, ProfilePage, AdminPage)
  components/   UI-компоненты (TaskView, QuizView, TheoryView, LevelUpModal, ...)
  hooks/        useProgress.js — прогресс, авторизация, синхронизация с Supabase; useTheme.js
  data/
    lessons/      lessonNN.json — уроки (id 1–52: 6 класс, id 101–125: 4 класс)
    olympiads/    варианты олимпиад (vsosh-YYYY.json, lomonosov-YYYY.json)
    weeks.json    программа по неделям и классам
    badges.json, ranks.json, onboarding-quiz.json, olympiad-calendar.json
  utils/        lessonLoader.js, olympiadLoader.js, checkAnswer.js, ranks.js
  lib/supabase.js  клиент Supabase для браузера (публичный ключ — так и задумано)
api/            serverless-функции Vercel
  db.js           серверный клиент Supabase (SUPABASE_URL, SUPABASE_SECRET_KEY)
  admin/users.js  список учеников для AdminPage (заголовок x-admin-token = ADMIN_PASSWORD)
  keepalive.js    ежедневный пинг базы, чтобы бесплатный Supabase не засыпал (CRON_SECRET)
  login.js, register.js, sync.js  НАСЛЕДИЕ: вход по коду из эпохи Turso, фронтенд их не вызывает
skill/          скилл генерации учебных материалов (SKILL.md + шаблоны в references/)
docs/           ТЗ на фичи (tz-*.md)
scripts/        migrate-to-supabase.mjs — разовая миграция из Turso (выполнена)
concepts/       HTML-концепты дизайна
```

## Данные

### Урок (`src/data/lessons/lessonNN.json`)

Уроки подхватываются автоматически через `import.meta.glob`, регистрировать их не нужно. Новый урок надо добавить в нужную неделю в `weeks.json`.

```
{ id, title, week, grade (4|6, по умолчанию 6), maxPoints, motivation,
  theory: "markdown с KaTeX",
  tasks: [{ id, type, level, text, answer, answerFormat, answerCount, answerLabels,
            options, correct, points, hint, hints, solution, solution2, mistakes }],
  quiz:  [{ question, options, correct, explanation }] }
```

- `maxPoints` = сумма `points` задач + 2 (теория) + 3 (если есть квиз) + 3 (бонус за все задачи). Не считать вручную: `npm run validate -- --fix`.
- Ответы проверяет `src/utils/checkAnswer.js`, поэтому формат `answer` должен быть ему понятен.

### Таблица `users` в Supabase

`user_id` (uuid из auth.users), `name`, `email`, `grade`, `progress` (jsonb), `updated_at`.
Прогресс также кешируется в `localStorage` и очищается при выходе.

## Правила

- **Персональные данные детей.** Не логировать и не отправлять в LLM имена и email учеников. Для аналитики использовать агрегаты или маскированные данные. Доступ агентов к базе — только на чтение.
- **Секреты.** Никогда не коммитить `.env*`, токены и ключи (`.gitignore` это закрывает). Секретный ключ Supabase живёт только в переменных окружения Vercel.
- **Учебный контент** генерировать по `skill/SKILL.md` и шаблонам в `skill/references/`. Каждый новый или изменённый урок проверять субагентом `solver` (`.claude/agents/solver.md`): он решает задачи вслепую через `scripts/lesson-tasks.mjs --blind` и сверяет с ответами. В задачах с выбором указывать правильный вариант полем `correct` (индекс), а не текстом в `answer`.
- **Стили.** Использовать семантические токены из `src/index.css`, не хардкодить hex-цвета (см. `docs/tz-stage3-system-design.md`).
- Перед коммитом: `npm run validate`, `npm run lint` и `npm run build` без ошибок.
- Язык интерфейса и контента — русский.
