import type { CrumbData } from '@u7-scl/fe-courses';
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

/** Текущий уровень крошек: подпись, название и позиция в списке родителя. */
export type CurrentLevel = {
  readonly level: CatalogLevel;
  readonly title: string;
  readonly position?: { readonly index: number; readonly total: number };
};

/**
 * Крошки каталога: корень «📖 Курсы», предки без номеров и текущий
 * уровень «{Уровень} i/N: {название}» жирным; курс вне опубликованного
 * списка — без i/N. Предок длиннее 34 знаков режется по границе слов.
 */
export class CoursesCrumbs {
  private constructor(
    private readonly ancestors: readonly string[],
    private readonly current: string,
  ) {}

  /** Крошки уровня каталога; `ancestors` — предки от курса к ближайшему. */
  static of(
    level: CurrentLevel,
    ancestors: readonly CrumbData[],
  ): CoursesCrumbs {
    return new CoursesCrumbs(
      ancestors.map((ancestor) => CoursesCrumbs.ancestor(ancestor)),
      CoursesCrumbs.level(level),
    );
  }

  /** Записывает крошки в текст: корень и текущий уровень — жирным. */
  write(text: TextBuilder): TextBuilder {
    text.text('📖 ').bold('Курсы');
    for (const ancestor of this.ancestors) {
      text.line().text(`› ${CoursesCrumbs.truncate(ancestor)}`);
    }
    return text.line().text('› ').bold(this.current);
  }

  private static ancestor(crumb: CrumbData): string {
    return `${LEVEL_TITLES[crumb.level]}: ${crumb.title}`;
  }

  private static level(level: CurrentLevel): string {
    const title = LEVEL_TITLES[level.level];
    const position = level.position;
    return position === undefined
      ? `${title}: ${level.title}`
      : `${title} ${position.index + 1}/${position.total}: ${level.title}`;
  }

  /** Обрезка по словам: многоточие после последнего целого слова, без союзов и предлогов на конце. */
  private static truncate(segment: string): string {
    if (segment.length <= MAX_PARENT_LENGTH) return segment;
    const budget = Math.max(5, MAX_PARENT_LENGTH - 3);
    const sliced = segment.slice(0, budget);
    const lastSpace = sliced.lastIndexOf(' ');
    const cut = lastSpace > 10 ? sliced.slice(0, lastSpace) : sliced;
    return `${cut
      .replace(
        /\s+(?:и|или|в|во|с|со|к|ко|о|об|на|по|за|из|от|под|над|для|a|an|the|and|or|in|on|at|to|for|of|with)$/iu,
        '',
      )
      .trimEnd()}...`;
  }
}
