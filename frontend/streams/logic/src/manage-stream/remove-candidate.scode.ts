import {
  GetStreamUcDef,
  GetStudentInactivityUcDef,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { RemoveCandidateScreenDef, StreamCardScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  Availability,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
  type Transition,
} from 'dmg-ui';

type Card = typeof RemoveCandidateScreenDef;

/**
 * Код экрана кандидата на снятие: название потока и `canManage` — из
 * `GetStreamUcDef`, дни и «учится ли» — из `GetStudentInactivityUcDef`, имя —
 * из `GetUsersByIdsUcDef`; экран их не пересчитывает (D-72). Имя
 * необязательно: профиля может не быть, тогда представление пишет «Студент».
 * Действие снятия скрыто без прав управления потоком и отключено, когда
 * студент уже не учится; `NOT_STUDYING` перехвачен — тот же адрес
 * перечитывается.
 *
 * @see ./remove-candidate.scode.test.ts
 */
export class RemoveCandidateScreenCode extends ScreenCode<Card> {
  override readonly actions: Partial<ActionSteps<Card>> = {
    markAbandoned: {
      command: ({ params }) => ({
        streamId: params.streamId,
        studentId: params.studentId,
        cause: 'inactivity',
      }),
      done: ({ params }) => this.cardOf(params.streamId),
      caught: ({ params }) =>
        RemoveCandidateScreenDef.at({
          streamId: params.streamId,
          studentId: params.studentId,
        }),
    },
    toStream: {
      done: ({ params }) => this.cardOf(params.streamId),
    },
  };

  override readonly availability: Partial<AvailabilityFns<Card>> = {
    markAbandoned: ({ data }) => {
      if (!data.canManage) return Availability.hidden();
      return data.inProgress
        ? Availability.yes()
        : Availability.disabled(StudentErrors.NOT_STUDYING.label);
    },
  };

  override async load({
    params,
    read,
  }: LoadContext<Card>): Promise<Result<DataOf<Card>, DomainError>> {
    const stream = await read(GetStreamUcDef, { streamId: params.streamId });
    if (!stream.ok) return stream;
    const inactivity = await read(GetStudentInactivityUcDef, {
      streamId: params.streamId,
      studentId: params.studentId,
    });
    if (!inactivity.ok) return inactivity;
    const studentUserId = inactivity.value.userId;
    const users = await read(GetUsersByIdsUcDef, {
      userIds: [studentUserId],
    });
    const studentName = users.ok
      ? users.value.find((user) => user.uuid === studentUserId)?.name
      : undefined;
    return ok({
      streamTitle: stream.value.title,
      ...(studentName === undefined ? {} : { studentName }),
      days: inactivity.value.inactiveDays,
      inProgress: inactivity.value.inProgress,
      canManage: stream.value.canManage,
    });
  }

  /** Адрес карточки потока — итог снятия и возврата. */
  private cardOf(streamId: string): Transition {
    return StreamCardScreenDef.at({ streamId });
  }
}
