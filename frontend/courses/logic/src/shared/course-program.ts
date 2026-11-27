import type { CourseStage, CourseView } from '@u7-scl/domain/course/contract';
import type { CrumbData, PlaceData, StageRowData } from './catalog.types';

/** Площадка модулей курса: этап, где модуль есть, или вся программа. */
export type CourseArea = {
  readonly moduleIds: readonly string[];
  readonly stage?: CourseStage;
};

/** Этап по номеру: сам этап и его позиция в программе. */
export type StageAt = {
  readonly stage: CourseStage;
  readonly position: PlaceData['position'];
};

/**
 * Программа курса для карточек каталога: этапы и модули, позиция
 * уровня в списке родителя и соседи. Курс без этапов и с одним этапом
 * показывает модули, с двумя и больше — этапы; область модуля — этап, где
 * он есть, иначе вся программа. Позиция курса — из опубликованного списка:
 * курса в нём нет, и позиции с соседями нет (адрес вне каталога).
 */
export class CourseProgram {
  private constructor(
    private readonly course: CourseView,
    private readonly catalog: readonly CourseView[],
  ) {}

  /** Программа курса; `catalog` — опубликованный список для позиции и соседей. */
  static of(
    course: CourseView,
    catalog: readonly CourseView[] = [],
  ): CourseProgram {
    return new CourseProgram(course, catalog);
  }

  get title(): string {
    return this.course.title;
  }

  /** Два этапа и больше — карточка курса показывает этапы, иначе модули. */
  get showsStages(): boolean {
    return this.course.stages.length >= 2;
  }

  /** Заголовок единственного этапа — для крошки; нет — `undefined`. */
  get stageTitle(): string | undefined {
    return this.course.stages.length === 1
      ? this.course.stages[0]?.title
      : undefined;
  }

  /** Строки этапов карточки курса: номер этапа — адрес перехода. */
  get stageRows(): StageRowData[] {
    return this.course.stages.map((stage, index) => ({
      title: stage.title,
      childCount: stage.moduleIds.length,
      stage: index,
    }));
  }

  /** Модули карточки курса: единственного этапа или всей программы. */
  get ownModuleIds(): readonly string[] {
    const only =
      this.course.stages.length === 1 ? this.course.stages[0] : undefined;
    return only === undefined ? this.course.moduleIds : only.moduleIds;
  }

  /** Позиция курса в опубликованном списке; курса вне списка — `undefined`. */
  get place(): PlaceData | undefined {
    const index = this.catalog.findIndex(
      (item) => item.uuid === this.course.uuid,
    );
    return index === -1
      ? undefined
      : CourseProgram.placeOf(
          this.catalog.map((item) => item.uuid),
          index,
        );
  }

  /** Крошки предков уровня этапа: курс. */
  get crumbsToStage(): CrumbData[] {
    return [{ level: 'course', title: this.course.title }];
  }

  /** Этап по номеру: номер вне программы — `undefined`. */
  stage(index: number): StageAt | undefined {
    const stage = this.course.stages[index];
    return stage === undefined
      ? undefined
      : { stage, position: { index, total: this.course.stages.length } };
  }

  /** Площадка модулей модуля: этап, где он есть, иначе вся программа. */
  areaOf(moduleId: string): CourseArea | undefined {
    const stage = this.course.stages.find((item) =>
      item.moduleIds.includes(moduleId),
    );
    if (stage !== undefined) return { moduleIds: stage.moduleIds, stage };
    return this.course.moduleIds.includes(moduleId)
      ? { moduleIds: this.course.moduleIds }
      : undefined;
  }

  /** Позиция и соседи модуля в его площадке; модуля в программе нет — `undefined`. */
  modulePlace(moduleId: string): PlaceData | undefined {
    const area = this.areaOf(moduleId);
    if (area === undefined) return undefined;
    const index = area.moduleIds.indexOf(moduleId);
    return index === -1
      ? undefined
      : CourseProgram.placeOf(area.moduleIds, index);
  }

  /** Крошки предков уровня модуля: курс и этап, если модуль в этапе. */
  crumbsToModule(moduleId: string): CrumbData[] {
    const area = this.areaOf(moduleId);
    const crumbs: CrumbData[] = [...this.crumbsToStage];
    if (area?.stage !== undefined) {
      crumbs.push({ level: 'stage', title: area.stage.title });
    }
    return crumbs;
  }

  private static placeOf(ids: readonly string[], index: number): PlaceData {
    const prev = ids[index - 1];
    const next = ids[index + 1];
    return {
      position: { index, total: ids.length },
      ...(prev === undefined ? {} : { prevId: prev }),
      ...(next === undefined ? {} : { nextId: next }),
    };
  }
}
