/**
 * Роль MENTOR записи пользователя вне модуля `user` не читается (D-OS-12):
 * права ментора даёт `isSchoolMentor()` (список школы). Исполняет `arch:check`.
 * @see ./mentor-role-scanner.test.ts
 */

import type { SourceFile } from 'dmg-core/arch';
import { LineScanner } from './line-scanner';
import { TEST_FILE } from './ui-code-scanner';

/** Фикстуры: чтение роли им открыто, как тестам. */
const FIXTURE_FILE = /\.fixture\.ts$/;
/** Модуль `user` — владелец роли записи; `backend/user/src/` не входит. */
const USER_MODULE = 'platform/domain/src/user/';

/**
 * Признаки чтения роли MENTOR записи: метод без аргументов (вызов или ссылка;
 * `isMentor(userId)` с аргументом — чужой метод, не роль записи), `hasRole`,
 * `.roles.includes`. Точка в `[.]`, чтобы текст шаблона не совпадал с признаком.
 */
const PATTERNS: readonly RegExp[] = [
  /[.]isMentor\b(?!\(\s*[^)\s])/,
  /\.hasRole\(\s*(['"`])MENTOR\1/,
  /\.roles\.includes\(\s*(['"`])MENTOR\1/,
];

const REASON =
  'права ментора даёт isSchoolMentor() (список школы); роль MENTOR записи — данные профиля, вне модуля user её не читают';

/** Сканер чтения роли MENTOR записи пользователя вне модуля `user`. */
export class MentorRoleScanner extends LineScanner {
  constructor() {
    super('D-OS-12', REASON, PATTERNS, MentorRoleScanner.isCode);
  }

  /** Файл кода вне тестовых и вне модуля `user`. */
  private static isCode(file: SourceFile): boolean {
    return (
      !TEST_FILE.test(file.path) &&
      !FIXTURE_FILE.test(file.path) &&
      !file.path.startsWith(USER_MODULE)
    );
  }
}
