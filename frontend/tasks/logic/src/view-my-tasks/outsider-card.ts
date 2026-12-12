import {
  GetGroupOutsiderUcDef,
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
 * Участник группы студентов без основания на «Моих задачах»: карточку
 * дочитывает `getGroupOutsider` (момент входа; отказ — без него). Решение
 * принято, когда участник не в списке (`status` ≠ `listed`). Строка итога —
 * исход по статусу у владельца: исключён, оставлен; вышел или получил
 * основание — только как «уже решено», после прошедшего нажатия строки нет.
 */
export class OutsiderCard implements DecidableTaskKind {
  readonly taskKind = STREAM_TASK_KINDS.groupOutsider;

  async card(task: MyTask, read: MyTasksRead): Promise<CardDraft | undefined> {
    const refs = v.safeParse(StreamTaskRefs.groupOutsider, task.refs);
    if (!refs.success) return undefined;
    const { participantId, userId } = refs.output;
    const outsider = await read(GetGroupOutsiderUcDef, { participantId });
    const since = outsider.ok ? outsider.value.since : undefined;
    return {
      userId,
      ...(since === undefined ? {} : { since }),
      complete: (person, waitingDays, directClosed) => ({
        kind: 'groupOutsider',
        participantId,
        userId,
        ...person,
        ...(since === undefined ? {} : { since }),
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
    const outsider = await read(GetGroupOutsiderUcDef, { participantId });
    if (!outsider.ok || outsider.value.status === 'listed') return undefined;
    const { status, userId } = outsider.value;
    const settled = { taskKind: this.taskKind, key: participantId, userId };
    if (status === 'gone' && !already) return settled;
    return {
      ...settled,
      line: { kind: 'groupOutsider', outcome: status, already },
    };
  }
}
