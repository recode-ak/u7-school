/**
 * Копия текста между фронт-модулями канала (D-OS-20): одинаковый строковый
 * литерал с кириллицей от 12 знаков в `frontend/<m>/chat/src` двух и более
 * модулей — нарушение. Общий текст живёт у хозяина (`public.ts` модуля) или в
 * `<канал>-kit` (D-UI-120 `dmg-ui`); импорт мимо входа ловит UI-32, копию —
 * этот сканер. Исполняет `arch:check`.
 * @see ./text-copy-scanner.test.ts
 */

import type { SourceFile } from 'dmg-core/arch';
import { TEST_FILE } from './ui-code-scanner';

/** Слой канала фронт-модуля; группа — имя модуля. */
const CHAT_FILE = /^frontend\/([^/]+)\/chat\/src\/.+\.ts$/;
/** Строка-комментарий (после отступа `//`, `*`, `/*`): пояснения не текст экрана. */
const COMMENT_LINE = /^\s*(\/\/|\*|\/\*)/;
/** Строка импорта: путь — не текст. */
const IMPORT_LINE = /^\s*(import|export)\b.*\bfrom\s+['"]/;
/** Литерал в кавычках или шаблон без подстановок — в пределах строки. */
const LITERAL =
  /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\$\n]|\\.|\$(?!\{))*)`/g;
/** Текст человека — с кириллицей. */
const CYRILLIC = /[а-яё]/i;
/** Порог длины в знаках: короче — подписи полей и слова, их общность естественна. */
const MIN_LENGTH = 12;

const RULE = 'D-OS-20';
const REASON =
  'общий текст — у хозяина (public.ts модуля) или в <канал>-kit (D-UI-120), не копией';
const SELF = 'scripts/text-copy-scanner.ts';

/** Место текста: файл, строка и модуль. */
type Place = {
  readonly path: string;
  readonly line: number;
  readonly module: string;
};

/**
 * Известные копии — запись долга «копии текстов» (`roadmap/debt/code.md`): текст, который
 * сейчас живёт копией в двух модулях. Снятая копия убирается отсюда — иначе
 * нарушение; список пуст — запись долга закрывается.
 */
export const KNOWN_TEXT_COPIES: readonly string[] = [
  'Проекты модуля',
  'Уроки проекта',
  '⚠️ Урок не найден или недоступен',
  '⚠️ Проект не найден или недоступен',
  '👥 Студентов:',
  '📥 Отзывов нет',
  '🙋 Заявка в группу студентов',
  '⏱ Типичное время на шаг:',
];

/** Сканер копий текста между фронт-модулями канала. */
export class TextCopyScanner {
  constructor(private readonly known: readonly string[] = KNOWN_TEXT_COPIES) {}

  /** Строки нарушений `<файл>:<строка>: «текст» — D-OS-20: …`. */
  check(files: readonly SourceFile[]): string[] {
    const places = TextCopyScanner.placesByText(files);
    const copies: string[] = [];
    for (const [text, at] of places) {
      const modules = [...new Set(at.map((place) => place.module))];
      if (modules.length < 2 || this.known.includes(text)) continue;
      const [first] = at;
      if (first === undefined) continue;
      copies.push(
        `${first.path}:${first.line}: «${text}» — ${RULE}: тот же текст в модулях ${modules.join(', ')}; ${REASON}`,
      );
    }
    const stale = this.known
      .filter((text) => {
        const at = places.get(text) ?? [];
        return new Set(at.map((place) => place.module)).size < 2;
      })
      .map(
        (text) =>
          `${SELF}: «${text}» — ${RULE}: известная копия больше не копия — убери из KNOWN_TEXT_COPIES`,
      );
    return [...copies, ...stale];
  }

  /** Тексты человека в файлах канала модулей: текст → места по порядку файлов. */
  private static placesByText(
    files: readonly SourceFile[],
  ): Map<string, Place[]> {
    const places = new Map<string, Place[]>();
    for (const file of files) {
      const module = CHAT_FILE.exec(file.path)?.[1];
      if (module === undefined || TEST_FILE.test(file.path)) continue;
      file.text.split('\n').forEach((source, i) => {
        if (COMMENT_LINE.test(source) || IMPORT_LINE.test(source)) return;
        for (const match of source.matchAll(LITERAL)) {
          const text = (match[1] ?? match[2] ?? match[3] ?? '').trim();
          if ([...text].length < MIN_LENGTH || !CYRILLIC.test(text)) continue;
          const at = places.get(text) ?? [];
          at.push({ path: file.path, line: i + 1, module });
          places.set(text, at);
        }
      });
    }
    return places;
  }
}
