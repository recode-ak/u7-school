import { GetCoursesIncludingModuleUcDef } from '@u7-scl/domain/course/contract';
import {
  CourseMentorsDqs,
  ListCourseMentorsUcDef,
  type ModuleCourses,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { type Caller, type Identified, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type Trace,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';

type Input = ParsedInputOf<typeof ListCourseMentorsUcDef>;

type Loaded = { readonly mentors: CourseMentorsDqs };

/** Ответы модуля курсов по модулям потоков — как есть, толкует домен. */
type Fetched = { readonly answers: readonly ModuleCourses[] };

/**
 * Менторы курса: модуль курсов спрашивается после Policy (D-58) — по вызову
 * `getCoursesIncludingModule` на различный модуль потоков; ответы толкует
 * `CourseMentorsDqs`.
 */
export class ListCourseMentorsUc extends UseCaseFromDef<
  typeof ListCourseMentorsUcDef,
  StreamDeps,
  Loaded,
  Identified,
  Fetched
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListCourseMentorsUcDef, deps, module);
  }

  protected async load() {
    const streams = await this.resolve.streams.findAll();
    return ok({ mentors: new CourseMentorsDqs(streams) });
  }

  protected override async fetch(
    { courseId }: Input,
    { mentors }: Loaded,
    caller: Caller,
    trace: Trace,
  ) {
    const answers: ModuleCourses[] = [];
    for (const moduleId of mentors.moduleIds()) {
      const courses = await this.call(
        GetCoursesIncludingModuleUcDef,
        { moduleId, courseIds: [courseId] },
        caller,
        trace,
      );
      if (!courses.ok) return courses;
      answers.push({ moduleId, courseIds: courses.value.courseIds });
    }
    return ok({ answers });
  }

  protected async execute(
    { courseId, exceptUserId }: Input,
    { mentors, answers }: Loaded & Fetched,
    _: UnitOfWork,
  ) {
    return ok(
      mentors
        .mentorIds(courseId, answers, exceptUserId)
        .map((mentorId) => ({ mentorId })),
    );
  }
}
