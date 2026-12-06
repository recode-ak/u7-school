import type { ProgramPlaceData } from '@u7-scl/ui';
import type { TextBuilder } from 'dmg-ui/chat-ui';

/** Уровень программы: как он называется в крошках. */
export type ProgramLevel = 'project' | 'lesson' | 'step';

const LEVEL_TITLES: Readonly<Record<ProgramLevel, string>> = {
  project: 'Проект',
  lesson: 'Урок',
  step: 'Шаг',
};

/**
 * Сегмент крошек: уровень, название и место в списке родителя. Название и
 * место приходят из данных экрана — очищены и подогнаны под предел подписи.
 */
export type ProgramCrumbSegment = {
  readonly level: ProgramLevel;
  readonly title: string;
  readonly position?: ProgramPlaceData['position'];
};

/** Корень крошек программы — чтение материала. */
export const PROGRAM_ROOT = '📖 Программа модуля';

/**
 * Крошки программы: корень (по умолчанию «📖 Программа модуля»; у шага
 * занятия — свой), предки и текущий уровень жирным с местом
 * «{Уровень} i/N: {название}».
 */
export class ProgramCrumbs {
  private constructor(
    private readonly ancestors: readonly string[],
    private readonly current: string,
    private readonly root: string,
  ) {}

  /** Крошки уровня программы; `ancestors` — предки от проекта к ближайшему. */
  static of(
    current: ProgramCrumbSegment,
    ancestors: readonly ProgramCrumbSegment[] = [],
    root: string = PROGRAM_ROOT,
  ): ProgramCrumbs {
    return new ProgramCrumbs(
      ancestors.map((ancestor) => ProgramCrumbs.segment(ancestor)),
      ProgramCrumbs.segment(current),
      root,
    );
  }

  /** Записывает крошки в текст: корень и текущий уровень жирным. */
  write(text: TextBuilder): TextBuilder {
    text.bold(this.root);
    for (const ancestor of this.ancestors) {
      text.line().text(`› ${ancestor}`);
    }
    return text.line().text('› ').bold(this.current);
  }

  private static segment(segment: ProgramCrumbSegment): string {
    const title = LEVEL_TITLES[segment.level];
    const position = segment.position;
    return position === undefined
      ? `${title}: ${segment.title}`
      : `${title} ${position.index + 1}/${position.total}: ${segment.title}`;
  }
}
