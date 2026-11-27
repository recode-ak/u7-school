import type {
  CourseCardScreenDef,
  LessonCardScreenDef,
  ModuleCardScreenDef,
  ProjectCardScreenDef,
} from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';

// Данные карточки — часть манифеста, а не своя схема: классы каталога
// отвечают ровно теми полями, которые проверяет схема данных экрана.

type CourseCardData = DataOf<typeof CourseCardScreenDef>;
type ModuleCardData = DataOf<typeof ModuleCardScreenDef>;
type ProjectCardData = DataOf<typeof ProjectCardScreenDef>;
type LessonCardData = DataOf<typeof LessonCardScreenDef>;

/** Карточка модуля: единственная с позицией, соседями и крошками сразу. */
type ModuleCard = NonNullable<ModuleCardData['module']>;

/** Крошка предка текущего уровня: уровень и название, без номера. */
export type CrumbData = ModuleCard['crumbs'][number];

/** Позиция и соседи уровня — поля карточки для листания. */
export type PlaceData = Pick<ModuleCard, 'position' | 'prevId' | 'nextId'>;

/** Строка ребёнка карточки курса: этап или модуль программы. */
export type CourseChildRowData = NonNullable<
  CourseCardData['course']
>['childRows'][number];

/** Строка этапа карточки курса. */
export type StageRowData = Extract<CourseChildRowData, { stage: number }>;

/** Строка модуля карточки курса и этапа. */
export type ModuleRowData = Extract<CourseChildRowData, { moduleId: string }>;

/** Строка проекта карточки модуля. */
export type ProjectRowData = ModuleCard['projects'][number];

/** Строка урока карточки проекта. */
export type LessonRowData = NonNullable<
  ProjectCardData['project']
>['lessons'][number];

/** Строка шага карточки урока: заголовок и статус — для значка. */
export type StepRowData = NonNullable<
  LessonCardData['lesson']
>['steps'][number];
