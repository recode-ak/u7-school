/**
 * migrate-study-sessions — разовая миграция занятий (study-time, Р-7).
 *
 * Работает через UC `stream`: `previewStudySessionsReconstruction` (отчёт,
 * ничего не пишет) → подтверждение → `reconstructStudySessions`. Файлы данных
 * скрипт не трогает: записи пишет UoW модуля.
 *
 * Использование:
 *   bun run scripts/migrate-study-sessions.ts            # предпросмотр → подтверждение → применение
 *   bun run scripts/migrate-study-sessions.ts --dry-run  # только предпросмотр
 *
 * ⚠️ Перед запуском на живых данных: остановить бота (`pm2 stop u7-school-bot`)
 * и сделать `bun run backup`.
 */

import { DATA_FILES, DataDirAudit } from '@u7-scl/assembly';
import {
  PreviewStudySessionsReconstructionUcDef,
  ReconstructStudySessionsUcDef,
  StreamModuleDef,
  type StudySessionsReport,
} from '@u7-scl/domain/stream/contract';
import type { Result } from 'dmg-core';
import { ScriptApp, type UcRejection } from './_app';
import { warnOnlyLogger } from './_course-client';

/** Ввод-вывод скрипта: подменяется в тестах. */
export interface MigrateIo {
  log(line: string): void;
  error(line: string): void;
  /** Вопрос оператору; `null` — ввода нет. */
  prompt(question: string): string | null;
}

const consoleIo: MigrateIo = {
  log: (line) => console.log(line),
  error: (line) => console.error(line),
  prompt: (question) => prompt(question),
};

const iso = (at: number) => new Date(at).toISOString();

/**
 * Чем не читаются записи студентов: битая запись роняет чтение всего файла,
 * а UC получает этот сбой как `SERVER_INTERNAL` — точный отказ оператору
 * строится здесь, до вызова, контрольным чтением каталога данных (тем же
 * разбором схемами, что у репозитория). `undefined` — файла нет или он читается.
 */
async function readProblem(dbDir: string): Promise<string | undefined> {
  const report = await new DataDirAudit(dbDir).run();
  const issue = report.issues.find((one) => one.file === DATA_FILES.student);
  if (issue === undefined) return undefined;
  const at =
    issue.index === undefined
      ? ''
      : ` → запись ${issue.index}${issue.uuid === undefined ? '' : ` (${issue.uuid})`}`;
  return `${issue.file}${at}: ${issue.message}`;
}

/** Отказ UC → сообщение оператору. */
export function describeRejection(error: UcRejection): string {
  return `${error.code}: ${error.label}`;
}

/** Строка отчёта и примеры восстановленных записей. */
export function renderReport(report: StudySessionsReport): string[] {
  const lines = [
    `записей ${report.records}, будет восстановлено ${report.reconstructed}, пропущено ${report.skipped}, занятий ${report.sessions}`,
  ];
  for (const one of report.examples) {
    lines.push(
      `  ${one.studentId}  занятий ${one.sessions}: ${iso(one.firstStartedAt)} → ${iso(one.lastEndedAt)}`,
    );
  }
  return lines;
}

/** Запуск скрипта; возвращает код выхода. */
export async function run(
  argv: string[],
  dbDir: string = process.env.DB_DIR ?? 'data',
  io: MigrateIo = consoleIo,
): Promise<number> {
  const unknown = argv.filter((a) => a !== '--dry-run');
  if (unknown.length > 0) {
    io.error(
      `❌ Неизвестный аргумент: ${unknown.join(', ')}. Допустим только --dry-run.`,
    );
    return 1;
  }
  const dryRun = argv.includes('--dry-run');

  const problem = await readProblem(dbDir);
  if (problem !== undefined) {
    io.error(`❌ файл содержит нечитаемую запись: ${problem}`);
    return 1;
  }

  const app = await ScriptApp.create({ dbDir, logger: warnOnlyLogger });

  const preview: Result<StudySessionsReport, UcRejection> = await app.run(
    StreamModuleDef,
    PreviewStudySessionsReconstructionUcDef,
    {},
  );
  if (!preview.ok) {
    io.error(`❌ ${describeRejection(preview.error)}`);
    return 1;
  }
  const report = preview.value;

  io.log('\n🕒 Миграция занятий');
  for (const line of renderReport(report)) io.log(line);

  if (report.reconstructed === 0) {
    io.log('\nВосстанавливать нечего — менять нечего.');
    return 0;
  }
  if (dryRun) {
    io.log('\n🔍 DRY-RUN: данные НЕ изменены.');
    return 0;
  }

  const answer = io.prompt('\nПрименить миграцию? [y/N]:');
  if (answer?.trim().toLowerCase() !== 'y') {
    io.log('Отменено.');
    return 0;
  }

  const applied = await app.run(
    StreamModuleDef,
    ReconstructStudySessionsUcDef,
    {},
  );
  if (!applied.ok) {
    io.error(`❌ ${describeRejection(applied.error)}`);
    return 1;
  }
  io.log(
    `✅ Готово: восстановлено занятий ${applied.value.sessions} у ${applied.value.reconstructed} записей.`,
  );
  return 0;
}

if (import.meta.main) {
  run(process.argv.slice(2))
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error('❌ Ошибка:', err.message || err);
      process.exit(1);
    });
}
