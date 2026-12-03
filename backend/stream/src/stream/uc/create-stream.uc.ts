import {
  type ContentSnapshot,
  GetModuleSnapshotUcDef,
} from '@u7-scl/domain/course/contract';
import {
  CreateStreamUcDef,
  SchoolDay,
  StreamAr,
  type StreamModuleDef,
  type StreamNumeratorAr,
} from '@u7-scl/domain/stream';
import { type Caller, CoreErrors, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type Trace,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';
import { StreamNumeratorSource } from '../../stream-numerator/stream-numerator.source';

type Input = ParsedInputOf<typeof CreateStreamUcDef>;

/**
 * Добытое после права: снимок контента модуля и запись нумератора школы —
 * номер выдаётся в той же единице работы, что и поток (Ф7а, В2).
 */
type Fetched = {
  readonly contentSnapshot: ContentSnapshot;
  readonly numerator: StreamNumeratorAr;
};

/** Контекст правила `startNotInPast`: день старта и «сегодня» по зоне школы. */
type Loaded = {
  readonly startDay: string;
  readonly today: string;
};

/**
 * Создание потока. Ментор — субъект вызова, школа — из настроек приложения;
 * снимок контента берётся у модуля курсов после проверки права (D-58), там же
 * загружается нумератор школы: номер выдаётся в той же единице работы, что и
 * поток (Ф7а, В2). День старта с экрана переводится в начало дня зоны школы.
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
    const numerator = await new StreamNumeratorSource(this.resolve).load(
      this.now(),
    );
    if (!numerator.ok) return numerator;
    return ok({
      contentSnapshot: snapshot.value,
      numerator: numerator.value,
    });
  }

  protected async execute(
    input: Input,
    { contentSnapshot, numerator }: Loaded & Fetched,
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
    // Нумератор первым (В2): второй из двух одновременных менторов получает
    // конфликт версии до записи потока — потока нет, номер не выдан дважды
    const issued = numerator.issue(this.resolve.streamNumberBase, this.now());
    if (!issued.ok) return issued;
    uow.register(numerator, this.resolve.streamNumerators);
    uow.register(created.value, this.resolve.streams);
    return ok({ streamId: created.value.uuid });
  }
}
