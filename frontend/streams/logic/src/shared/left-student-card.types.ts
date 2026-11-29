import type { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import type { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';

/** Чтения, которые нужны общей части ухода: название потока и профиль ушедшего. */
export type LeftStudentReads = {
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
