#!/usr/bin/env node
// PostToolUse hook: после правки урока или weeks.json запускает валидатор.
// Ошибки возвращаются Claude через stderr + exit 2, чтобы он сразу их исправил.

import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

let input = '';
process.stdin.on('data', (c) => (input += c));
process.stdin.on('end', () => {
  let filePath = '';
  try {
    filePath = JSON.parse(input).tool_input?.file_path || '';
  } catch {
    process.exit(0);
  }

  const lessonMatch = filePath.match(/src\/data\/lessons\/lesson(\d+)\.json$/);
  const isWeeks = /src\/data\/weeks\.json$/.test(filePath);
  if (!lessonMatch && !isWeeks) process.exit(0);

  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const args = [join(root, 'scripts/validate-lessons.mjs')];
  if (lessonMatch) args.push(String(parseInt(lessonMatch[1], 10)));

  try {
    execFileSync('node', args, { cwd: root, encoding: 'utf8', stdio: 'pipe' });
    process.exit(0);
  } catch (e) {
    const out = (e.stdout || '') + (e.stderr || '');
    console.error(`Валидатор уроков нашёл ошибки после правки ${filePath}. Исправь их:\n${out.trim()}`);
    process.exit(2);
  }
});
