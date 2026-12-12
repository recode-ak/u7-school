/**
 * Вход `testing` модуля `course` для тестов вне модуля (TST-07). Здесь —
 * только то, чего нет в контракте (`…/course/contract`): формы записей на
 * диске и Def, нужные мирам бота для проверки инвариантов.
 */

/** Миры бота: Def агрегата курса — проверка инвариантов мира. */
export { CourseArDef } from './course/course.ar';
/** Миры бота: запись курса на диске (`courses.json`). */
export type { CourseState } from './course/course.state';
/** Миры бота: инвариант программы курса — проверка инвариантов мира. */
export { CourseProgramInvariant } from './course/course.state';
/** Миры бота: запись урока на диске. */
export type { LessonState } from './lesson/lesson.state';
/** Миры бота: запись модуля на диске. */
export type { ModuleState, ProjectEntity } from './module/module.state';
/** Миры бота: статус в записи курса на диске. */
export { Status } from './status';
/** Миры бота: запись шага на диске. */
export type { StepState } from './step/step.state';
