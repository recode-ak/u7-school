import { GetGroupJoinRequestUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { CardGuard, ProfilePerson, Visible } from '@u7-scl/fe-app';
import {
  GROUP_REQUEST_TEXTS,
  GroupRequestScreenDef,
  ProfileScreenDef,
} from '@u7-scl/ui';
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
 * Отказ с необязательным словом организатора: поле `note` шага; «След.» без
 * слова — вход UC без `note`.
 */
const decline = () => ({
  command: ({
    params,
    input,
  }: {
    readonly params: { readonly participantId: string };
    readonly input: { readonly note?: string };
  }) => ({
    participantId: params.participantId,
    ...(input.note === undefined ? {} : { note: input.note }),
  }),
  done: stay,
  caught: stay,
});

/**
 * Код экрана заявки в группу студентов: заявка — из `GetGroupJoinRequestUcDef`
 * по участнику, подавший — из `GetUsersByIdsUcDef` (нет профиля или чтение
 * отказало — данные без подавшего); `directClosed` — личный чат подавшего с
 * ботом закрыт (`directChannel: 'blocked'`), нет профиля — `false`. Решённая заявка получает строку итога, решения скрыты; «Профиль»
 * открывает профиль подавшего и скрыт, пока профиль не прочитан. Право решать и статус заявки проверяет домен; его отказы
 * `REQUEST_NOT_PENDING` и `NOT_FOUND` перехвачены — экран перечитывается.
 *
 * @see ./group-request.scode.test.ts
 */
export class GroupRequestScreenCode extends ScreenCode<Request> {
  override readonly actions: Partial<ActionSteps<Request>> = {
    approve: decide(),
    decline: decline(),
    profile: {
      done: ({ data }) =>
        ProfileScreenDef.at({
          userId: CardGuard.required(
            data.applicant,
            'groupRequest',
            'подавшего',
          ).uuid,
        }),
    },
  };

  override readonly availability: Partial<AvailabilityFns<Request>> = {
    approve: ({ data }) => GroupRequestScreenCode.whenPending(data.status),
    decline: ({ data }) => GroupRequestScreenCode.whenPending(data.status),
    profile: ({ data }) => Visible.when(data.applicant !== undefined),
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
      ...(user === undefined
        ? {}
        : {
            applicant: ProfilePerson.of(user),
          }),
      requestedAt,
      status,
      directClosed: user?.directChannel === 'blocked',
      ...(status === 'pending'
        ? {}
        : { decisionLabel: GROUP_REQUEST_TEXTS[status] }),
    });
  }

  private static whenPending(status: string) {
    return status === 'pending' ? Availability.yes() : Availability.hidden();
  }
}
