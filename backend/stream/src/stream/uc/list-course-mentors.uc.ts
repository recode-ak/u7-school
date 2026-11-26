import { GetCoursesIncludingModuleUcDef } from '@u7-scl/domain/course/contract';
import {
  CourseMentorsDqs,
  ListCourseMentorsUcDef,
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

/** Ответ модуля курсов: какие из модулей потоков входят в курс. */
type Fetched = { readonly includedModuleIds: readonly string[] };

/**
 * Менторы курса: все потоки → по вызову `getCoursesIncludingModule` на
 * различный модуль (после Policy, D-58) → `CourseMentorsDqs`. Первый отказ
 * модуля курсов — ответ UC.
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
    const answers: { moduleId: string; courseIds: readonly string[] }[] = [];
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
    return ok({
      includedModuleIds: answers
        .filter((answer) => answer.courseIds.includes(courseId))
        .map((answer) => answer.moduleId),
    });
  }

  protected async execute(
    { exceptUserId }: Input,
    { mentors, includedModuleIds }: Loaded & Fetched,
    _: UnitOfWork,
  ) {
    return ok(
      mentors
        .mentorIds(includedModuleIds, exceptUserId)
        .map((mentorId) => ({ mentorId })),
    );
  }
}
