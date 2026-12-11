import {
  type ContentSnapshot,
  CourseErrors,
  type CourseView,
  GetCourseUcDef,
  GetModuleSnapshotUcDef,
  GetModuleUcDef,
  GetStepsByLessonsUcDef,
  ListCoursesUcDef,
  ModuleErrors,
  type ModuleView,
  type StepsByLesson,
} from '@u7-scl/domain/course/contract';
import type { WishState } from '@u7-scl/domain/wish/testing';
import { ok } from 'dmg-core';
import { RuntimeKit } from 'dmg-ui/testing/fixtures';
import { CoursesTestSet } from './courses-test-set.test-kit';
import { OTHER_USER, refuse, serveWishes } from './courses-wishes.test-kit';

const T0 = Date.UTC(2026, 7, 26, 10);

/** Детерминированный uuid: серия — разряд сотен, номер — остаток. */
export const catalogId = (series: number, n: number): string =>
  `00000000-0000-4000-8000-${String(series * 100 + n).padStart(12, '0')}`;

/** Курс по номеру: `course(1)`. */
export const courseId = (n: number) => catalogId(1, n);
/** Модуль по номеру. */
export const moduleId = (n: number) => catalogId(2, n);
/** Проект по номеру. */
export const projectId = (n: number) => catalogId(3, n);
/** Урок по номеру. */
export const lessonId = (n: number) => catalogId(4, n);
/** Шаг по номеру. */
export const stepId = (n: number) => catalogId(5, n);

/** Курс с программой и этапами `[заголовок, номера модулей этапа]`. */
export const courseOf = (
  n: number,
  title: string,
  moduleNumbers: number[],
  stages: [title: string, moduleNumbers: number[]][] = [],
): CourseView => ({
  uuid: courseId(n),
  title,
  description: 'Курс каталога',
  authorId: OTHER_USER,
  status: 'published',
  moduleIds: moduleNumbers.map(moduleId),
  stages: stages.map(([stageTitle, numbers]) => ({
    title: stageTitle,
    moduleIds: numbers.map(moduleId),
  })),
  createdAt: T0,
  updatedAt: T0,
  version: 1,
});

/** Снимок модуля: проект `[номер, заголовок, [[номер урока, заголовок, шагов]]]`. */
export const snapshotOf = (
  projects: [number, string, [number, string, number][]][],
): ContentSnapshot =>
  projects.map(([n, title, lessons]) => ({
    projectId: projectId(n),
    projectTitle: title,
    lessons: lessons.map(([ln, lessonTitle, steps]) => ({
      lessonId: lessonId(ln),
      lessonTitle,
      stepIds: Array.from({ length: steps }, (_, i) => stepId(ln * 10 + i)),
    })),
  }));

/**
 * Запись модуля, как её отдаёт `getModule`: опубликованные проекты — из снимка
 * модуля, черновики — как у автора, который их видит.
 */
const moduleView = (
  id: string,
  title: string,
  snapshot: ContentSnapshot,
  drafts: readonly string[],
): ModuleView => ({
  uuid: id,
  title,
  description: 'Модуль каталога',
  authorId: OTHER_USER,
  status: 'published',
  projects: [
    ...snapshot.map((project) => ({
      uuid: project.projectId,
      title: project.projectTitle,
      status: 'published' as const,
      lessonIds: project.lessons.map((lesson) => lesson.lessonId),
    })),
    ...drafts.map((draftTitle, i) => ({
      uuid: catalogId(6, i + 1),
      title: draftTitle,
      status: 'draft' as const,
      lessonIds: [],
    })),
  ],
  createdAt: T0,
  updatedAt: T0,
  version: 1,
});

/**
 * Мир каталога: что отвечают чтения экранов. `published` — порядок списка
 * `listCourses`; курс из `courses`, которого нет в `published`, открывается
 * по адресу вне списка. Модуль без записи в `modules` — отказ
 * `MODULE_NOT_FOUND` у `getModule` и `getModuleSnapshot`.
 */
export class CatalogWorld {
  readonly courses = new Map<string, CourseView>();
  readonly published: string[] = [];
  readonly modules = new Map<string, string>();
  readonly snapshots = new Map<string, ContentSnapshot>();
  readonly drafts = new Map<string, readonly string[]>();
  readonly steps: StepsByLesson = {};
  readonly wishes: WishState[] = [];

  /** Курс: в каталоге (`listed`) или только по адресу. */
  withCourse(course: CourseView, listed = true): this {
    this.courses.set(course.uuid, course);
    if (listed) this.published.push(course.uuid);
    return this;
  }

  /**
   * Модуль с названием и снимком проектов; `drafts` — заголовки проектов-
   * черновиков, которые `getModule` отдаёт автору (в снимок они не входят).
   */
  withModule(
    n: number,
    title: string,
    snapshot: ContentSnapshot = [],
    drafts: readonly string[] = [],
  ): this {
    this.modules.set(moduleId(n), title);
    this.snapshots.set(moduleId(n), snapshot);
    this.drafts.set(moduleId(n), drafts);
    return this;
  }

  /** Видимые шаги урока `[заголовок, статус]` — ответ `getStepsByLessons`. */
  withSteps(
    lesson: number,
    steps: [string, 'draft' | 'published' | 'archived'][],
  ): this {
    this.steps[lessonId(lesson)] = steps.map(([description, status], i) => ({
      uuid: stepId(lesson * 10 + i),
      description,
      status,
    }));
    return this;
  }

  /** Набор курсов с кодом и мир, отвечающий на чтения. */
  kit(): RuntimeKit {
    const kit = new RuntimeKit(CoursesTestSet.codes());
    kit.ucs.answer(ListCoursesUcDef, () =>
      ok(this.published.flatMap((id) => this.courses.get(id) ?? [])),
    );
    kit.ucs.answer(GetCourseUcDef, (call) => {
      const id = (call.input as { courseId: string }).courseId;
      const course = this.courses.get(id);
      return course
        ? ok(course)
        : refuse(CourseErrors.NOT_FOUND.make({ courseId: id }));
    });
    kit.ucs.answer(GetModuleUcDef, (call) => {
      const id = (call.input as { moduleId: string }).moduleId;
      const title = this.modules.get(id);
      return title === undefined
        ? refuse(ModuleErrors.NOT_FOUND.make({ moduleId: id }))
        : ok(
            moduleView(
              id,
              title,
              this.snapshots.get(id) ?? [],
              this.drafts.get(id) ?? [],
            ),
          );
    });
    kit.ucs.answer(GetModuleSnapshotUcDef, (call) => {
      const id = (call.input as { moduleId: string }).moduleId;
      const snapshot = this.snapshots.get(id);
      return snapshot === undefined
        ? refuse(ModuleErrors.NOT_FOUND.make({ moduleId: id }))
        : ok(snapshot);
    });
    kit.ucs.answer(GetStepsByLessonsUcDef, (call) => {
      const ids = (call.input as { lessonIds: string[] }).lessonIds;
      return ok(
        Object.fromEntries(
          ids.flatMap((id) =>
            this.steps[id] ? [[id, this.steps[id]] as const] : [],
          ),
        ),
      );
    });
    serveWishes(kit, this.wishes);
    return kit;
  }
}
