import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { StreamCardScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import type { Address, ReadPort } from 'dmg-ui';

/** Чтения, которые нужны общей части ухода: название потока и профиль ушедшего. */
type LeftStudentReads = {
  readonly reads: readonly (
    | typeof GetUsersByIdsUcDef
    | typeof GetStreamUcDef
  )[];
};

/** Payload события ухода: оба события несут `streamId` и `userId`. */
export type LeftStudentPayload = {
  readonly streamId: string;
  readonly userId: string;
};

/** Данные уведомления об уходе: название потока и имя ушедшего, если профиль есть. */
export type LeftStudentData = {
  readonly studentName?: string;
  readonly streamTitle: string;
};

/**
 * Общая часть уведомлений об уходе студента: название потока и имя ушедшего
 * читаются от имени получателя (`getStream` по `streamId`, `getUsersByIds` по
 * `userId` события). Профиля нет — данных без имени: представление пишет
 * «Студент». Ссылка — карточка потока из payload.
 */
export class LeftStudentCard {
  private constructor() {}

  /**
   * Данные уведомления; отказ любого из чтений — отказ загрузки, доставки не
   * будет.
   */
  static async data(
    read: ReadPort<LeftStudentReads>,
    payload: LeftStudentPayload,
  ): Promise<Result<LeftStudentData, DomainError>> {
    const stream = await read(GetStreamUcDef, {
      streamId: payload.streamId,
    });
    if (!stream.ok) return stream;
    const users = await read(GetUsersByIdsUcDef, {
      userIds: [payload.userId],
    });
    if (!users.ok) return users;
    const studentName = users.value.find(
      (user) => user.uuid === payload.userId,
    )?.name;
    return ok({
      ...(studentName === undefined ? {} : { studentName }),
      streamTitle: stream.value.title,
    });
  }

  /** Ссылка уведомления — карточка потока из payload события. */
  static links(payload: LeftStudentPayload): readonly Address[] {
    return [StreamCardScreenDef.at({ streamId: payload.streamId })];
  }
}
