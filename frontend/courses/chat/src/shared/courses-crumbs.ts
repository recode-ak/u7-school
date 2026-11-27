import { CatalogTitle } from '@u7-scl/fe-courses';
import type { PositionData } from '@u7-scl/ui';
import type { TextBuilder } from 'dmg-ui/chat-ui';

/** Уровень каталога: как он называется в крошках. */
export type CatalogLevel = 'course' | 'stage' | 'module' | 'project' | 'lesson';

const LEVEL_TITLES: Readonly<Record<CatalogLevel, string>> = {
  course: 'Курс',
  stage: 'Этап',
  module: 'Модуль',
  project: 'Проект',
  lesson: 'Урок',
};

/** Длина промежуточного сегмента крошек: дальше — обрезка по словам. */
const MAX_PARENT_LENGTH = 34;

/**
 * Сегмент крошек: уровень, название и позиция в списке родителя. Позиция
 * есть — сегмент идёт с номером «{Уровень} i/N: {название}»; нет — «{Уровень}: {название}».
 */
export type CrumbSegment = {
  readonly level: CatalogLevel;
  readonly title: string;
  readonly position?: PositionData;
};

/**
 * Крошки каталога: корень «📖 Курсы», предки и текущий уровень жирным.
 * Предок длиннее 34 знаков режется по границе слов — как подпись кнопки.
 */
export class CoursesCrumbs {
  private constructor(
    private readonly ancestors: readonly string[],
    private readonly current: string,
  ) {}

  /** Крошки уровня каталога; `ancestors` — предки от курса к ближайшему. */
  static of(
    current: CrumbSegment,
    ancestors: readonly CrumbSegment[] = [],
  ): CoursesCrumbs {
    return new CoursesCrumbs(
      ancestors.map((ancestor) => CoursesCrumbs.segment(ancestor)),
      CoursesCrumbs.segment(current),
    );
  }

  /** Записывает крошки в текст: корень и текущий уровень — жирным. */
  write(text: TextBuilder): TextBuilder {
    text.text('📖 ').bold('Курсы');
    for (const ancestor of this.ancestors) {
      text.line().text(`› ${CatalogTitle.fit(ancestor, MAX_PARENT_LENGTH)}`);
    }
    return text.line().text('› ').bold(this.current);
  }

  private static segment(segment: CrumbSegment): string {
    const title = LEVEL_TITLES[segment.level];
    const position = segment.position;
    return position === undefined
      ? `${title}: ${segment.title}`
      : `${title} ${position.index + 1}/${position.total}: ${segment.title}`;
  }
}
