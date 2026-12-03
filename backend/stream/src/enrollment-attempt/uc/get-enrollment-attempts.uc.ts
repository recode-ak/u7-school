import {
  ENROLLMENT_ATTEMPTS_LIMIT,
  GetEnrollmentAttemptsUcDef,
  StreamErrors,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { type Caller, err, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

type Input = ParsedInputOf<typeof GetEnrollmentAttemptsUcDef>;

/**
 * Попытки ввода кодового слова вызывающего в потоке: остаток и срок
 * блокировки на момент «сейчас». Записи пары нет — три попытки: поток без
 * слова записей попыток не заводит. Счёт и серию считает агрегат попыток.
 */
export class GetEnrollmentAttemptsUc extends UseCaseFromDef<
  typeof GetEnrollmentAttemptsUcDef,
  StreamDeps,
  undefined,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(GetEnrollmentAttemptsUcDef, deps, module);
  }

  protected async load() {
    return ok(undefined);
  }

  protected async execute(
    { streamId }: Input,
    _: undefined,
    __: UnitOfWork,
    caller: Caller<StreamUser>,
  ) {
    const { streams, attempts } = this.resolve;
    const stream = await streams.findById(streamId);
    if (!stream) return err(StreamErrors.NOT_FOUND.make({ streamId }));
    const attempt = await attempts.findByPair(
      this.subject(caller).uuid,
      streamId,
    );
    const at = this.now();
    const keyChangedAt = stream.enrollmentKeyChangedAt();
    const lockedUntil = attempt?.lockedUntil(at, keyChangedAt);
    const attemptsLeft =
      attempt?.attemptsLeft(at, keyChangedAt) ?? ENROLLMENT_ATTEMPTS_LIMIT;
    return ok(
      lockedUntil === undefined
        ? { attemptsLeft }
        : { attemptsLeft, lockedUntil },
    );
  }
}
