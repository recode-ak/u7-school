import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { StreamCardScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import type { Address, ReadPort } from 'dmg-ui';
import type {
  StreamStudentData,
  StreamStudentPayload,
  StreamStudentReads,
} from './stream-student-card.types';

/**
 * Общая часть уведомлений о студенте потока (уход, запись, заявка): название
 * потока и имя студента читаются от имени получателя (`getStream` по
 * `streamId`, `getUsersByIds` по `userId` события). Профиля нет — данных без имени: представление пишет
 * «Студент». Ссылка — карточка потока из payload.
 */
export class StreamStudentCard {
  private constructor() {}

  /**
   * Данные уведомления; отказ любого из чтений — отказ загрузки, доставки не
   * будет.
   */
  static async data(
    read: ReadPort<StreamStudentReads>,
    payload: StreamStudentPayload,
  ): Promise<Result<StreamStudentData, DomainError>> {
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
  static links(payload: StreamStudentPayload): readonly Address[] {
    return [StreamCardScreenDef.at({ streamId: payload.streamId })];
  }
}
