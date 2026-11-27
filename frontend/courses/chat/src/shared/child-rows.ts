import {
  ChildButtonTitle,
  type CourseChildRowData,
  type LessonRowData,
  type ProjectRowData,
  type StepRowData,
} from '@u7-scl/fe-courses';
import type { TextBuilder } from 'dmg-ui/chat-ui';
import { CountedNoun } from './counted-noun';

/** Значок статуса шага: черновик и архив — отметка, опубликованный без значка. */
const STEP_MARKS: Readonly<Record<StepRowData['status'], string | undefined>> =
  { draft: '🚧', published: undefined, archived: '🗄' };

/**
 * Список детей уровня текстом: подзаголовок жирным и строки
 * «{n}. {название} ({N} модулей)»; у шага урока вместо числа — значок
 * статуса. Названия очищены так же, как подписи кнопок перехода.
 */
export class ChildRows {
  private constructor(
    private readonly subtitle: string,
    private readonly lines: readonly string[],
  ) {}

  /** Этапы курса: число модулей этапа. */
  static stages(rows: readonly CourseChildRowData[]): ChildRows {
    return new ChildRows(
      'Этапы курса',
      rows.flatMap((row, index) =>
        'stage' in row
          ? [
              ChildRows.line(
                index,
                row.title,
                CountedNoun.MODULES.text(row.childCount),
              ),
            ]
          : [],
      ),
    );
  }

  /** Модули: число проектов; подзаголовок — «Модули курса» или «Модули этапа». */
  static modules(
    subtitle: string,
    rows: readonly CourseChildRowData[],
  ): ChildRows {
    return new ChildRows(
      subtitle,
      rows.flatMap((row, index) =>
        'moduleId' in row
          ? [
              ChildRows.line(
                index,
                row.title,
                CountedNoun.PROJECTS.text(row.childCount),
              ),
            ]
          : [],
      ),
    );
  }

  /** Проекты модуля: число уроков. */
  static projects(rows: readonly ProjectRowData[]): ChildRows {
    return new ChildRows(
      'Проекты модуля',
      rows.map((row, index) =>
        ChildRows.line(
          index,
          row.title,
          CountedNoun.LESSONS.text(row.childCount),
        ),
      ),
    );
  }

  /** Уроки проекта: число шагов. */
  static lessons(rows: readonly LessonRowData[]): ChildRows {
    return new ChildRows(
      'Уроки проекта',
      rows.map((row, index) =>
        ChildRows.line(
          index,
          row.title,
          CountedNoun.STEPS.text(row.childCount),
        ),
      ),
    );
  }

  /** Шаги урока: только заголовки, детей у шага нет. */
  static steps(rows: readonly StepRowData[]): ChildRows {
    return new ChildRows(
      'Шаги урока',
      rows.map((row, index) =>
        ChildRows.line(index, row.title, undefined, STEP_MARKS[row.status]),
      ),
    );
  }

  /** Записывает подзаголовок и строки в текст. */
  write(text: TextBuilder): TextBuilder {
    text.paragraph().bold(`${this.subtitle}:`);
    for (const line of this.lines) {
      text.line().text(line);
    }
    return text;
  }

  private static line(
    index: number,
    title: string,
    meta: string | undefined,
    mark: string | undefined = undefined,
  ): string {
    const markText = mark === undefined ? '' : `${mark} `;
    const metaText = meta === undefined ? '' : ` (${meta})`;
    return `${index + 1}. ${markText}${ChildButtonTitle.clean(title)}${metaText}`;
  }
}
