import { GetGroupJoinRequestUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { GROUP_REQUEST_TEXTS, GroupRequestScreenDef } from '@u7-scl/ui';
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

type Request = typeof GroupRequestScreenDef;

/** Тот же адрес — экран остаётся и перечитывает заявку. */
const stay = ({
  params,
}: {
  readonly params: { readonly participantId: string };
}): Transition =>
  GroupRequestScreenDef.at({ participantId: params.participantId });

/** Шаг решения по заявке участника из адреса; чужое решение перехвачено — экран перечитан. */
const decide = () => ({
  command: ({
    params,
  }: {
    readonly params: { readonly participantId: string };
  }) => ({ participantId: params.participantId }),
  done: stay,
  caught: stay,
});

/**
 * Код экрана заявки в группу студентов: заявка — из `GetGroupJoinRequestUcDef`
 * по участнику, имя и ник подавшего — из `GetUsersByIdsUcDef` (нет профиля или
 * чтение отказало — данные без имени). Решённая заявка получает строку итога,
 * действия скрыты. Право решать и статус заявки проверяет домен; его отказы
 * `REQUEST_NOT_PENDING` и `NOT_FOUND` перехвачены — экран перечитывается.
 *
 * @see ./group-request.scode.test.ts
 */
export class GroupRequestScreenCode extends ScreenCode<Request> {
  override readonly actions: Partial<ActionSteps<Request>> = {
    approve: decide(),
    decline: decide(),
  };

  override readonly availability: Partial<AvailabilityFns<Request>> = {
    approve: ({ data }) => GroupRequestScreenCode.whenPending(data.status),
    decline: ({ data }) => GroupRequestScreenCode.whenPending(data.status),
  };

  override async load({
    params,
    read,
  }: LoadContext<Request>): Promise<Result<DataOf<Request>, DomainError>> {
    const request = await read(GetGroupJoinRequestUcDef, {
      participantId: params.participantId,
    });
    if (!request.ok) return request;
    const { userId, status, requestedAt } = request.value;
    const users = await read(GetUsersByIdsUcDef, { userIds: [userId] });
    const user = users.ok
      ? users.value.find((one) => one.uuid === userId)
      : undefined;
    return ok({
      ...(user === undefined ? {} : { name: user.name }),
      ...(user?.nick === undefined ? {} : { nick: user.nick }),
      requestedAt,
      status,
      ...(status === 'pending'
        ? {}
        : { decisionLabel: GROUP_REQUEST_TEXTS[status] }),
    });
  }

  private static whenPending(status: string) {
    return status === 'pending' ? Availability.yes() : Availability.hidden();
  }
}
