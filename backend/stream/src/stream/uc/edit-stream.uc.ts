import {
  EditStreamUcDef,
  SchoolDay,
  type StreamAr,
  type StreamEdit,
  StreamErrors,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { CoreErrors, err, ok, type Timestamp } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

type Input = ParsedInputOf<typeof EditStreamUcDef>;

/** Контекст правила `startNotInPast`: изменённый день школы, «сегодня», поток. */
type Loaded = {
  readonly stream: StreamAr;
  readonly startDay: string | undefined;
  readonly today: string;
};

/**
 * Правка потока: день с экрана переводится в начало дня зоны школы, но
 * только когда он изменился — иначе дата со временем у старого потока
 * съехала бы на полночь. Инвариант по статусу решает `StreamAr.edit`.
 */
export class EditStreamUc extends UseCaseFromDef<
  typeof EditStreamUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  private readonly day: SchoolDay;

  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(EditStreamUcDef, deps, module);
    this.day = new SchoolDay(deps.schoolZone);
  }

  /**
   * Поток ищется только в своей школе: чужой для сборки — тот же `NOT_FOUND`,
   * что и несуществующий, даже для администратора.
   */
  protected async load({ streamId, startDay }: Input) {
    const stream = await this.resolve.streams.findById(streamId);
    if (!stream || stream.view().schoolId !== this.resolve.schoolId) {
      return err(StreamErrors.NOT_FOUND.make({ streamId }));
    }
    return ok({
      stream,
      startDay:
        startDay === undefined
          ? undefined
          : this.day.changedDay(stream.view().startDate, startDay),
      today: this.day.dayOf(this.now()),
    });
  }

  protected async execute(
    input: Input,
    { stream, startDay }: Loaded,
    uow: UnitOfWork,
  ) {
    // Устаревшее действие клиента — отказ до правки (D-57).
    const expected = this.expectVersion(stream, input.expectedVersion);
    if (!expected.ok) return expected;
    const startDate =
      startDay === undefined ? undefined : this.day.startOf(startDay);
    // День проверен схемой, а зона школы не пропускает целых дней: пустой
    // результат здесь — расхождение схемы и зоны, то есть баг, не отказ человеку.
    if (startDay !== undefined && startDate === undefined) {
      return CoreErrors.SERVER_INTERNAL.err();
    }
    const edited = stream.edit(this.change(input, startDate), this.now());
    if (!edited.ok) return edited;
    const changed = edited.value === 'changed';
    if (changed) uow.register(stream, this.resolve.streams);
    return ok({ changed });
  }

  /** Вход UC → правка Ar: `startDay` в момент, остальное поле в поле. */
  private change(input: Input, startDate?: Timestamp): StreamEdit {
    const {
      streamId: _,
      startDay: __,
      expectedVersion: ___,
      ...fields
    } = input;
    return { ...fields, ...(startDate === undefined ? {} : { startDate }) };
  }
}
