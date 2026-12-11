import {
  GetGroupJoinRequestUcDef,
  STREAM_TASK_KINDS,
  StreamTaskRefs,
} from '@u7-scl/domain/stream/contract';
import {
  ListMyTasksUcDef,
  type MyTasksPage,
} from '@u7-scl/domain/task/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { CardGuard, ProfilePerson, Visible } from '@u7-scl/fe-app';
import { LocalZone } from '@u7-scl/kernel';
import { MyTasksScreenDef, type PersonVo, ProfileScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
  type Transition,
} from 'dmg-ui';
import * as v from 'valibot';

type Screen = typeof MyTasksScreenDef;
type Data = DataOf<Screen>;
type Read = LoadContext<Screen>['read'];
type Task = NonNullable<MyTasksPage['task']>;
type Card = NonNullable<Data['card']>;
type JoinCard = Extract<Card, { kind: 'groupJoinRequest' }>;

/** Заявка карточки: адрес решения, подавший и момент подачи — не прочитана, нет. */
type JoinRequest = {
  readonly participantId: string;
  readonly userId: string;
  readonly requestedAt?: number;
};

/** Решённая заявка из адреса: исход и подавший. */
type Decided = {
  readonly outcome: 'approved' | 'declined';
  readonly userId: string;
};

const DAY_MS = 86_400_000;

/** Карточка заявки из данных шага; другой карточки у решения нет — его прячет доступность. */
const joinCard = (data: Data): JoinCard =>
  CardGuard.required(
    data.card?.kind === 'groupJoinRequest' ? data.card : undefined,
    'myTasks',
    'карточки заявки',
  );

/**
 * Решение заявки карточки: вход — участник из задачи; после решения — та же
 * страница со строкой итога, отказ «уже решено» — с признаком.
 */
const decide = () => ({
  command: ({ data }: { readonly data: Data }) => ({
    participantId: joinCard(data).participantId,
  }),
  done: ({ data }: { readonly data: Data }): Transition =>
    MyTasksScreenDef.at({
      page: data.page,
      decided: joinCard(data).participantId,
    }),
  caught: ({ data }: { readonly data: Data }): Transition =>
    MyTasksScreenDef.at({
      page: data.page,
      decided: joinCard(data).participantId,
      alreadyDecided: true,
    }),
});

/**
 * Код «Моих задач»: задачи и фактическая страница — `listMyTasks`; карточку
 * заявки в группу дочитывает у потоков (`getGroupJoinRequest` — момент
 * подачи; отказ — без него) и одним `getUsersByIds` — подавших карточки и
 * решённой заявки (нет профиля или отказ — без человека). Задача вида, которого
 * код не знает, или `refs` не по схеме — карточка `other`. «Ждёт» —
 * календарные дни по зоне места от подачи, не прочитана — от открытия задачи.
 * Строка итога — по `decided` из адреса: заявка решена — исход, ждёт или не
 * прочитана — строки нет. Решения — UC потоков, их отказы «уже решено»
 * перехвачены: переход — та же страница с признаком. Часы — `now`, у сборки —
 * системные.
 *
 * @see ./my-tasks.scode.test.ts
 */
export class MyTasksScreenCode extends ScreenCode<Screen> {
  override readonly actions: ActionSteps<Screen> = {
    approve: decide(),
    decline: decide(),
    profile: {
      done: ({ data }) =>
        ProfileScreenDef.at({ userId: joinCard(data).userId }),
    },
    prev: { done: ({ data }) => MyTasksScreenDef.at({ page: data.page - 1 }) },
    next: { done: ({ data }) => MyTasksScreenDef.at({ page: data.page + 1 }) },
    mainMenu: { done: () => MyTasksScreenDef.exits.mainMenu.with() },
  };

  override readonly availability: Partial<AvailabilityFns<Screen>> = {
    approve: ({ data }) => Visible.when(data.card?.kind === 'groupJoinRequest'),
    decline: ({ data }) => Visible.when(data.card?.kind === 'groupJoinRequest'),
    profile: ({ data }) =>
      Visible.when(
        data.card?.kind === 'groupJoinRequest' &&
          data.card.person !== undefined,
      ),
    prev: ({ data }) => Visible.when(data.page > 0),
    next: ({ data }) => Visible.when(data.page < data.total - 1),
  };

  constructor(private readonly now: () => number = Date.now) {
    super();
  }

  override async load({
    params,
    read,
    context,
  }: LoadContext<Screen>): Promise<Result<Data, DomainError>> {
    const mine = await read(ListMyTasksUcDef, { page: params.page ?? 0 });
    if (!mine.ok) return mine;
    const { total, page, task } = mine.value;
    const request =
      task === undefined
        ? undefined
        : await MyTasksScreenCode.joinRequest(task, read);
    const decided =
      params.decided === undefined
        ? undefined
        : await MyTasksScreenCode.decided(params.decided, read);
    const people = await MyTasksScreenCode.people(
      [request?.userId, decided?.userId],
      read,
    );
    const zone = LocalZone.of(context.timeZone);
    const waitingDays = (since: number): number =>
      (Date.parse(zone.dayOf(this.now())) - Date.parse(zone.dayOf(since))) /
      DAY_MS;
    return ok({
      total,
      page,
      ...(task === undefined
        ? {}
        : {
            card:
              request === undefined
                ? { kind: 'other', waitingDays: waitingDays(task.openedAt) }
                : {
                    kind: 'groupJoinRequest',
                    participantId: request.participantId,
                    userId: request.userId,
                    ...MyTasksScreenCode.personOf(people, request.userId),
                    ...(request.requestedAt === undefined
                      ? {}
                      : { requestedAt: request.requestedAt }),
                    waitingDays: waitingDays(
                      request.requestedAt ?? task.openedAt,
                    ),
                  },
          }),
      ...(decided === undefined
        ? {}
        : {
            decided: {
              outcome: decided.outcome,
              ...MyTasksScreenCode.personOf(people, decided.userId),
              already: params.alreadyDecided === true,
            },
          }),
    });
  }

  /** Заявка в группу по задаче; вид не тот или `refs` не по схеме — `undefined`. */
  private static async joinRequest(
    task: Task,
    read: Read,
  ): Promise<JoinRequest | undefined> {
    const refs = v.safeParse(StreamTaskRefs.groupJoinRequest, task.refs);
    if (task.kind !== STREAM_TASK_KINDS.groupJoinRequest || !refs.success) {
      return undefined;
    }
    const { participantId, userId } = refs.output;
    const request = await read(GetGroupJoinRequestUcDef, { participantId });
    return request.ok
      ? { participantId, userId, requestedAt: request.value.requestedAt }
      : { participantId, userId };
  }

  /** Решённая заявка участника из адреса; ждёт или не прочитана — `undefined`. */
  private static async decided(
    participantId: string,
    read: Read,
  ): Promise<Decided | undefined> {
    const request = await read(GetGroupJoinRequestUcDef, { participantId });
    if (!request.ok || request.value.status === 'pending') return undefined;
    return { outcome: request.value.status, userId: request.value.userId };
  }

  /** Профили подавших одним чтением; отказ — никого. */
  private static async people(
    ids: readonly (string | undefined)[],
    read: Read,
  ): Promise<readonly PersonVo[]> {
    const userIds = [
      ...new Set(ids.filter((id): id is string => id !== undefined)),
    ];
    if (userIds.length === 0) return [];
    const users = await read(GetUsersByIdsUcDef, { userIds });
    return users.ok ? users.value.map((user) => ProfilePerson.of(user)) : [];
  }

  /** Поле `person` подавшего; профиля нет — пусто. */
  private static personOf(
    people: readonly PersonVo[],
    userId: string,
  ): { person?: PersonVo } {
    const person = people.find((one) => one.uuid === userId);
    return person === undefined ? {} : { person };
  }
}
