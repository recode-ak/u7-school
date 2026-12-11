import {
  ContentSnapshotTree,
  GetCourseUcDef,
  GetModuleSnapshotUcDef,
  ModuleErrors,
} from '@u7-scl/domain/course/contract';
import {
  CourseUsageDqs,
  GetCourseUsageUcDef,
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

type Input = ParsedInputOf<typeof GetCourseUsageUcDef>;

type Loaded = { readonly usage: CourseUsageDqs };

/** Модули курса и шаги их снимков; модуль без читаемого снимка в `stepsByModule` не входит. */
type Fetched = {
  readonly moduleIds: readonly string[];
  readonly stepsByModule: Record<string, number>;
};

/**
 * Использование курса: курс и снимки его модулей читаются через `course`
 * после Policy (API-07); модуль без снимка (`MODULE_NOT_FOUND`) пропускается, прочие ошибки — отказ UC.
 * Расчёт — `CourseUsageDqs`. Потоки отбирает DQS из `findAll()`: в фильтре
 * репозитория нет модуля.
 */
export class GetCourseUsageUc extends UseCaseFromDef<
  typeof GetCourseUsageUcDef,
  StreamDeps,
  Loaded,
  Identified,
  Fetched
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(GetCourseUsageUcDef, deps, module);
  }

  protected async load() {
    const streams = await this.resolve.streams.findAll();
    return ok({ usage: new CourseUsageDqs(streams) });
  }

  protected override async fetch(
    { courseId }: Input,
    _: Loaded,
    caller: Caller,
    trace: Trace,
  ) {
    const course = await this.call(GetCourseUcDef, { courseId }, caller, trace);
    if (!course.ok) return course;
    const { moduleIds } = course.value;
    const stepsByModule: Record<string, number> = {};
    for (const moduleId of moduleIds) {
      const snapshot = await this.call(
        GetModuleSnapshotUcDef,
        { moduleId },
        caller,
        trace,
      );
      if (snapshot.ok) {
        stepsByModule[moduleId] = new ContentSnapshotTree(
          snapshot.value,
        ).stepCount();
      } else if (snapshot.error.code !== ModuleErrors.NOT_FOUND.code) {
        return snapshot;
      }
    }
    return ok({ moduleIds, stepsByModule });
  }

  protected async execute(
    _: Input,
    { usage, moduleIds, stepsByModule }: Loaded & Fetched,
    __: UnitOfWork,
  ) {
    return ok(usage.usage(moduleIds, stepsByModule));
  }
}
