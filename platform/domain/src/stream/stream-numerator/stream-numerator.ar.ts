import {
  Aggregate,
  AggregateDef,
  ok,
  type Result,
  type Timestamp,
} from 'dmg-core';
import { StreamNumeratorState } from './stream-numerator.state';
import type { CreateStreamNumerator } from './stream-numerator.types';

export const StreamNumeratorArDef = AggregateDef.define({
  name: 'stream-numerator',
  label: 'Нумератор потоков школы',
  description:
    'Последний номер потока, выданный системой: один счёт на школу, сквозной по модулям курсов.',
  state: StreamNumeratorState,
  events: {},
  errors: {},
});

/**
 * Агрегат нумератора потоков школы (Ф7а, В1): выдаёт следующий номер потока.
 * Начальное значение — основание школы (последний номер «до системы»), в запись
 * оно не попадает: пока `lastNumber` нет, счёт идёт от него, после первой
 * выдачи основание не читается. Версия закрывает гонку двух первых выдач.
 * Событий нет — номер нужен только в названии, которое ментор правит сам (В3).
 *
 * @see stream-numerator.ar.test.ts — основание, серия выдач, запись без номера
 */
export class StreamNumeratorAr extends Aggregate<typeof StreamNumeratorArDef> {
  private constructor(state: StreamNumeratorState) {
    super(StreamNumeratorArDef, state);
  }

  /**
   * Пустой нумератор: номера ещё не выдавали, `createdAt = updatedAt = at`,
   * версия 0. `uuid` — из входа: id нумератора выводит из id школы
   * прикладной слой (ARC-02), одно и то же id на школу даёт конфликт версии
   * при гонке.
   */
  static create(
    { uuid }: CreateStreamNumerator,
    at: Timestamp,
  ): Result<StreamNumeratorAr, never> {
    return ok(new StreamNumeratorAr(StreamNumeratorAr.newState(uuid, at)));
  }

  /** Восстановление из хранилища — запись разобрана `StreamNumeratorArDef.state`. */
  static restore(snapshot: StreamNumeratorState): StreamNumeratorAr {
    return new StreamNumeratorAr(snapshot);
  }

  // ── Вопросы ──

  /**
   * Какой номер получит следующий поток при основании `base`: последний выданный
   * + 1, а пока выдачи не было — основание + 1. Вопрос ничего не меняет.
   */
  nextNumber(base: number): number {
    return (this.state.lastNumber ?? base) + 1;
  }

  // ── Запись ──

  /**
   * Выдать следующий номер и запомнить его в записи: `lastNumber` двигается,
   * версия и `updatedAt` растут. Возвращает выданный номер — больше он никуда
   * не идёт (В3). Отказать выдаче нечем: `errors` агрегата пусты.
   */
  issue(base: number, at: Timestamp): Result<number, never> {
    const issued = this.nextNumber(base);
    return this.change(at, (draft) => {
      draft.lastNumber = issued;
      return ok(issued);
    });
  }
}
