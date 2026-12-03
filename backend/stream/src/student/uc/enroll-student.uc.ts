import type { ModulePrerequisite } from '@u7-scl/domain/course/contract';
import { GetModulePrerequisiteUcDef } from '@u7-scl/domain/course/contract';
import {
  EnrollmentAttemptAr,
  type EnrollmentAttemptPair,
  EnrollStudentUcDef,
  PassedModulesDqs,
  type StreamAr,
  StreamErrors,
  type StreamModuleDef,
  StudentAr,
} from '@u7-scl/domain/stream';
import {
  type Caller,
  err,
  type Identified,
  ok,
  type Result,
  type Timestamp,
  type UseCaseErrorOf,
} from 'dmg-core';
import {
  type ParsedInputOf,
  type RawOutputOf,
  type Trace,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import { EnrollmentAttemptId } from '../../enrollment-attempt/enrollment-attempt-id';
import type { StreamDeps } from '../../stream.module';

/** Загруженное — свои данные, контекст правил зачисления. */
type Loaded = {
  readonly stream: StreamAr;
  readonly enrollmentKey?: string;
  readonly userId: string;
  readonly attempt?: EnrollmentAttemptAr;
  readonly at: Timestamp;
  readonly userStudents: readonly StudentAr[];
  readonly userStreams: readonly StreamAr[];
};

/** Контекст правила `prerequisitePassed` — ответ модуля курсов (D-58, `fetch`). */
type Fetched = { readonly prerequisite: ModulePrerequisite };

type Input = ParsedInputOf<typeof EnrollStudentUcDef>;

export class EnrollStudentUc extends UseCaseFromDef<
  typeof EnrollStudentUcDef,
  StreamDeps,
  Loaded,
  Identified,
  Fetched
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(EnrollStudentUcDef, deps, module);
  }

  /** Свои данные: поток, субъект, его записи, потоки этих записей и попытки пары. */
  protected async load(
    { streamId, enrollmentKey }: Input,
    caller: Caller<Identified>,
  ) {
    const { streams, students, attempts } = this.resolve;
    const stream = await streams.findById(streamId);
    if (!stream) return err(StreamErrors.NOT_FOUND.make({ streamId }));
    const userId = this.subject(caller).uuid;
    const attempt = await attempts.findByPair(userId, streamId);
    const userStudents = await students.findByUser(userId);
    const streamIds = [...new Set(userStudents.map((s) => s.view().streamId))];
    const found = await Promise.all(
      streamIds.map((id) => streams.findById(id)),
    );
    const userStreams = found.filter((s): s is StreamAr => s !== undefined);
    return ok({
      stream,
      enrollmentKey,
      userId,
      attempt,
      at: this.now(),
      userStudents,
      userStreams,
    });
  }

  /** Условие допуска — `this.call` (фасад `course`, D-43) после Policy (D-58). */
  protected override async fetch(
    _: Input,
    { stream, userStudents, userStreams }: Loaded,
    caller: Caller<Identified>,
    trace: Trace,
  ) {
    const passedModuleIds = new PassedModulesDqs(
      userStudents,
      userStreams,
    ).moduleIds();
    const prerequisite = await this.call(
      GetModulePrerequisiteUcDef,
      { moduleId: stream.view().moduleId, passedModuleIds },
      caller,
      trace,
    );
    if (!prerequisite.ok) return prerequisite;
    return ok({ prerequisite: prerequisite.value });
  }

  /**
   * Кодовое слово сверяется последним: у тех, кому записываться нельзя, оно не
   * тратится. Неверное слово — исход `ok` с записью попытки в той же единице
   * работы (Р-7, П-1): отказ UC ничего не пишет. Верное — сбрасывает счёт.
   */
  protected async execute(
    { enrollmentKey }: Input,
    { stream, userId, attempt, at }: Loaded,
    uow: UnitOfWork,
  ): Promise<
    Result<
      RawOutputOf<typeof EnrollStudentUcDef>,
      UseCaseErrorOf<typeof EnrollStudentUcDef>
    >
  > {
    if (!stream.acceptsEnrollmentKey(enrollmentKey)) {
      let record = attempt;
      if (record === undefined) {
        const pair: EnrollmentAttemptPair = { userId, streamId: stream.uuid };
        const created = EnrollmentAttemptAr.create(
          { uuid: EnrollmentAttemptId.of(pair), ...pair },
          at,
        );
        if (!created.ok) return created;
        record = created.value;
      }
      const failure = record.recordFailure(at, stream.enrollmentKeyChangedAt());
      if (!failure.ok) return failure;
      uow.register(record, this.resolve.attempts);
      return ok({ outcome: 'wrong_key', ...failure.value });
    }
    if (attempt !== undefined) {
      const reset = attempt.reset(at);
      if (!reset.ok) return reset;
      if (reset.value === 'reset') uow.register(attempt, this.resolve.attempts);
    }
    const firstStepId = stream.firstStepId();
    if (firstStepId === undefined) {
      // biome-ignore lint/plugin: ERR-01: недостижимо — правило streamHasSteps отказывает потоку без шагов до execute
      throw new Error('Правило streamHasSteps пропустило поток без шагов');
    }
    const enrolled = StudentAr.enroll(
      {
        uuid: crypto.randomUUID(),
        streamId: stream.uuid,
        userId,
        moduleId: stream.view().moduleId,
        firstStepId,
      },
      at,
    );
    if (!enrolled.ok) return enrolled;
    uow.register(enrolled.value, this.resolve.students);
    return ok({ outcome: 'enrolled', studentId: enrolled.value.uuid });
  }
}
