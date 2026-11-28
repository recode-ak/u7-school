import {
  AcceptGroupJoinUcDef,
  OutsiderWatchDqs,
  type StreamAr,
  type StreamModuleDef,
  type StudentAr,
} from '@u7-scl/domain/stream';
import { type Identified, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';

type Input = ParsedInputOf<typeof AcceptGroupJoinUcDef>;
type Loaded = {
  readonly streams: readonly StreamAr[];
  readonly records: readonly StudentAr[];
};

/**
 * Вступление в группу студентов школы (О-1, вариант A): команда сигнала
 * сообщества. Постороннему событие публикуют потоки — по одному на ментора
 * (D-15: несколько агрегатов одной UoW; отката нет — при сбое записи второго
 * потока событие первого уже уйдёт).
 */
export class AcceptGroupJoinUc extends UseCaseFromDef<
  typeof AcceptGroupJoinUcDef,
  StreamDeps,
  Loaded,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(AcceptGroupJoinUcDef, deps, module);
  }

  /** Записи пользователя (нет `userId` — нет записей) и потоки школы. */
  protected async load({ userId }: Input) {
    const records =
      userId === undefined
        ? []
        : await this.resolve.students.findByUser(userId);
    const streams = await this.resolve.streams.findAll({
      schoolId: this.resolve.schoolId,
    });
    return ok({ streams, records });
  }

  protected async execute(
    { userId }: Input,
    { streams, records }: Loaded,
    uow: UnitOfWork,
  ) {
    for (const stream of new OutsiderWatchDqs(
      streams,
      records,
    ).outsiderStreams()) {
      const noted = stream.noteOutsider(userId, this.now());
      if (!noted.ok) return noted;
      uow.register(stream, this.resolve.streams);
    }
    return ok({});
  }
}
