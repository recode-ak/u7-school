import {
  type ContentSnapshot,
  GetModuleSnapshotUcDef,
} from '@u7-scl/domain/course/contract';
import {
  CreateStreamUcDef,
  SchoolDay,
  StreamAr,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { type Caller, CoreErrors, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type Trace,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

type Input = ParsedInputOf<typeof CreateStreamUcDef>;

/** Ответ модуля курсов — снимок контента, фиксируемый в потоке. */
type Fetched = { readonly contentSnapshot: ContentSnapshot };

/** Контекст правила `startNotInPast`: день старта и «сегодня» по зоне школы. */
type Loaded = {
  readonly startDay: string;
  readonly today: string;
};

/**
 * Создание потока. Ментор — субъект вызова, школа — из настроек приложения;
 * снимок контента берётся у модуля курсов после проверки права (D-58). День
 * старта с экрана переводится в начало дня зоны школы.
 */
export class CreateStreamUc extends UseCaseFromDef<
  typeof CreateStreamUcDef,
  StreamDeps,
  Loaded,
  StreamUser,
  Fetched
> {
  private readonly day: SchoolDay;

  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(CreateStreamUcDef, deps, module);
    this.day = new SchoolDay(deps.schoolZone);
  }

  protected async load({ startDay }: Input) {
    return ok({ startDay, today: this.day.dayOf(this.now()) });
  }

  protected override async fetch(
    { moduleId }: Input,
    _loaded: Loaded,
    caller: Caller<StreamUser>,
    trace: Trace,
  ) {
    const snapshot = await this.call(
      GetModuleSnapshotUcDef,
      { moduleId },
      caller,
      trace,
    );
    if (!snapshot.ok) return snapshot;
    return ok({ contentSnapshot: snapshot.value });
  }

  protected async execute(
    input: Input,
    { contentSnapshot }: Loaded & Fetched,
    uow: UnitOfWork,
    caller: Caller<StreamUser>,
  ) {
    const { startDay, ...fields } = input;
    const startDate = this.day.startOf(startDay);
    // День проверен схемой, а зона школы не пропускает целых дней: пустой
    // результат здесь — расхождение схемы и зоны, то есть баг, не отказ человеку.
    if (startDate === undefined) return CoreErrors.SERVER_INTERNAL.err();
    const created = StreamAr.create(
      {
        ...fields,
        startDate,
        uuid: crypto.randomUUID(),
        schoolId: this.resolve.schoolId,
        mentorId: this.subject(caller).uuid,
        contentSnapshot,
      },
      this.now(),
    );
    if (!created.ok) return created;
    uow.register(created.value, this.resolve.streams);
    return ok({ streamId: created.value.uuid });
  }
}
