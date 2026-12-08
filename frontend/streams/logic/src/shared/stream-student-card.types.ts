import type { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import type { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';

/** Чтения общей части уведомлений о студенте: название потока и профиль студента. */
export type StreamStudentReads = {
  readonly reads: readonly (
    | typeof GetUsersByIdsUcDef
    | typeof GetStreamUcDef
  )[];
};

/** Payload событий о студенте потока (уход, запись, заявка): события несут `streamId` и `userId`. */
export type StreamStudentPayload = {
  readonly streamId: string;
  readonly userId: string;
};

/** Данные уведомления о студенте: название потока и имя студента, если профиль есть. */
export type StreamStudentData = {
  readonly studentName?: string;
  readonly streamTitle: string;
};
