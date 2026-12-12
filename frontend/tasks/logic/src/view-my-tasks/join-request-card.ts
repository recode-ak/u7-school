import {
  GetGroupJoinRequestUcDef,
  STREAM_TASK_KINDS,
  StreamTaskRefs,
} from '@o-scl/domain/stream/contract';
import * as v from 'valibot';
import type {
  CardDraft,
  DecidableTaskKind,
  MyTask,
  MyTasksRead,
  Settled,
} from './my-tasks.types';

/**
 * Заявка в группу студентов на «Моих задачах»: карточку дочитывает
 * `getGroupJoinRequest` (момент подачи; отказ — без него), решение принято,
 * когда заявка не ждёт; строка итога — исход заявки.
 */
export class JoinRequestCard implements DecidableTaskKind {
  readonly taskKind = STREAM_TASK_KINDS.groupJoinRequest;

  async card(task: MyTask, read: MyTasksRead): Promise<CardDraft | undefined> {
    const refs = v.safeParse(StreamTaskRefs.groupJoinRequest, task.refs);
    if (!refs.success) return undefined;
    const { participantId, userId } = refs.output;
    const request = await read(GetGroupJoinRequestUcDef, { participantId });
    const requestedAt = request.ok ? request.value.requestedAt : undefined;
    return {
      userId,
      ...(requestedAt === undefined ? {} : { since: requestedAt }),
      complete: (person, waitingDays, directClosed) => ({
        kind: 'groupJoinRequest',
        participantId,
        userId,
        ...person,
        ...(requestedAt === undefined ? {} : { requestedAt }),
        waitingDays,
        directClosed,
      }),
    };
  }

  async settled(
    participantId: string,
    already: boolean,
    read: MyTasksRead,
  ): Promise<Settled | undefined> {
    const request = await read(GetGroupJoinRequestUcDef, { participantId });
    if (!request.ok || request.value.status === 'pending') return undefined;
    return {
      taskKind: this.taskKind,
      key: participantId,
      userId: request.value.userId,
      line: {
        kind: 'groupJoinRequest',
        outcome: request.value.status,
        already,
      },
    };
  }
}
