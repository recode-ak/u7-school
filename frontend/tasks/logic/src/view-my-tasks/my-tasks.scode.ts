import {
  ListMyTasksUcDef,
  type MyTasksPage,
} from '@u7-scl/domain/task/contract';
import {
  GetUsersByIdsUcDef,
  type UserPublicView,
} from '@u7-scl/domain/user/contract';
import { CardGuard, ProfilePerson, Visible } from '@u7-scl/fe-app';
import { LocalZone } from '@u7-scl/kernel';
import { MyTasksScreenDef, type PersonVo, ProfileScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  type ParamsOf,
  ScreenCode,
  type Transition,
} from 'dmg-ui';
import { JoinRequestCard } from './join-request-card';
import type {
  DecidedKind,
  MyTask,
  MyTaskCard,
  MyTaskKind,
  MyTasksRead,
  Settled,
} from './my-tasks.types';
import { OutsiderCard } from './outsider-card';

type Screen = typeof MyTasksScreenDef;
type Data = DataOf<Screen>;
type Params = ParamsOf<Screen>;

const DAY_MS = 86_400_000;

/** Виды дел, которые экран умеет показать: вид адреса строки итога → его код. */
const KINDS: Readonly<Record<DecidedKind, MyTaskKind>> = {
  groupJoinRequest: new JoinRequestCard(),
  groupOutsider: new OutsiderCard(),
};

/** Карточка с человеком из данных шага; у незнакомого дела решения и профиля нет — их прячет доступность. */
const personCard = (data: Data): Exclude<MyTaskCard, { kind: 'other' }> =>
  CardGuard.required(
    data.card?.kind === 'other' ? undefined : data.card,
    'myTasks',
    'карточки дела',
  );

/**
 * Решение дела карточки вида `kind`: вход — участник из задачи; после
 * решения — та же страница со строкой итога, отказ «уже решено» — с признаком.
 */
const decide = (kind: DecidedKind) => ({
  command: ({ data }: { readonly data: Data }) => ({
    participantId: personCard(data).participantId,
  }),
  done: ({ data }: { readonly data: Data }): Transition =>
    MyTasksScreenDef.at({
      page: data.page,
      decidedKind: kind,
      decidedKey: personCard(data).participantId,
    }),
  caught: ({ data }: { readonly data: Data }): Transition =>
    MyTasksScreenDef.at({
      page: data.page,
      decidedKind: kind,
      decidedKey: personCard(data).participantId,
      alreadyDecided: true,
    }),
});

/**
 * Решение дела карточки вида `kind` с необязательным словом организатора
 * (отказ по заявке, исключение участника): `note` шага поля; «След.» без
 * слова — вход UC без `note`.
 */
const decideWithNote = (kind: DecidedKind) => {
  const { done, caught } = decide(kind);
  return {
    command: ({
      data,
      input,
    }: {
      readonly data: Data;
      readonly input: { readonly note?: string };
    }) => ({
      participantId: personCard(data).participantId,
      ...(input.note === undefined ? {} : { note: input.note }),
    }),
    done,
    caught,
  };
};

/**
 * Код «Моих задач»: задачи и фактическая страница — `listMyTasks`; карточку
 * дочитывает класс вида дела у владельца (`JoinRequestCard` — заявка в
 * группу, `OutsiderCard` — участник без основания; отказ — без момента), людей
 * карточки и решённого дела — одним `getUsersByIds` (нет профиля или отказ —
 * без человека). Задача вида, которого код не знает, или `refs` не по схеме —
 * карточка `other`. «Ждёт» — календарные дни по зоне места от начала дела, не
 * прочитано — от открытия задачи. Строка итога — по делу из адреса (вид и
 * ключ) у класса его вида: решение принято — исход, ждёт или не прочитано —
 * строки нет. Задачу решённого дела экран не показывает и не считает, даже если
 * реакция владельца её ещё не закрыла. Решения — UC потоков, их отказы «уже решено»
 * перехвачены: переход — та же страница с признаком. Часы — `now`, у сборки —
 * системные.
 *
 * @see ./my-tasks.scode.test.ts
 */
export class MyTasksScreenCode extends ScreenCode<Screen> {
  override readonly actions: ActionSteps<Screen> = {
    approve: decide('groupJoinRequest'),
    decline: decideWithNote('groupJoinRequest'),
    exclude: decideWithNote('groupOutsider'),
    keep: decide('groupOutsider'),
    profile: {
      done: ({ data }) =>
        ProfileScreenDef.at({ userId: personCard(data).userId }),
    },
    prev: { done: ({ data }) => MyTasksScreenDef.at({ page: data.page - 1 }) },
    next: { done: ({ data }) => MyTasksScreenDef.at({ page: data.page + 1 }) },
    mainMenu: { done: () => MyTasksScreenDef.exits.mainMenu.with() },
  };

  override readonly availability: Partial<AvailabilityFns<Screen>> = {
    approve: ({ data }) => Visible.when(data.card?.kind === 'groupJoinRequest'),
    decline: ({ data }) => Visible.when(data.card?.kind === 'groupJoinRequest'),
    exclude: ({ data }) => Visible.when(data.card?.kind === 'groupOutsider'),
    keep: ({ data }) => Visible.when(data.card?.kind === 'groupOutsider'),
    profile: ({ data }) =>
      Visible.when(
        data.card !== undefined &&
          data.card.kind !== 'other' &&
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
    const settled = await MyTasksScreenCode.settled(params, read);
    const mine = await MyTasksScreenCode.page(params.page ?? 0, settled, read);
    if (!mine.ok) return mine;
    const { total, page, task } = mine.value;
    const draft =
      task === undefined
        ? undefined
        : await MyTasksScreenCode.draft(task, read);
    const people = await MyTasksScreenCode.people(
      [draft?.userId, settled?.userId],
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
              draft === undefined
                ? { kind: 'other', waitingDays: waitingDays(task.openedAt) }
                : draft.complete(
                    MyTasksScreenCode.personOf(people, draft.userId),
                    waitingDays(draft.since ?? task.openedAt),
                    MyTasksScreenCode.directClosed(people, draft.userId),
                  ),
          }),
      ...(settled?.line === undefined
        ? {}
        : {
            decided: {
              ...settled.line,
              ...MyTasksScreenCode.personOf(people, settled.userId),
            },
          }),
    });
  }

  /**
   * Страница задач без дела, решённого прошлым нажатием. Его задачу
   * закрывает реакция владельца, а шина не ждёт обработчиков: перечитывание
   * после нажатия может её опередить. Тогда задача не в счёте, на её месте —
   * соседняя: следующая, у последней — предыдущая.
   */
  private static async page(
    asked: number,
    settled: Settled | undefined,
    read: MyTasksRead,
  ): Promise<Result<MyTasksPage, DomainError>> {
    const mine = await read(ListMyTasksUcDef, { page: asked });
    if (!mine.ok || settled === undefined) return mine;
    const { total, page, task } = mine.value;
    if (task?.kind !== settled.taskKind || task.key !== settled.key) {
      return mine;
    }
    if (total === 1) return ok({ total: 0, page: 0 });
    const last = page === total - 1;
    const neighbour = await read(ListMyTasksUcDef, {
      page: last ? page - 1 : page + 1,
    });
    if (!neighbour.ok) return neighbour;
    return ok({
      total: total - 1,
      page: last ? page - 1 : page,
      ...(neighbour.value.task === undefined
        ? {}
        : { task: neighbour.value.task }),
    });
  }

  /** Карточка задачи у класса её вида; вид не знаком или `refs` не по схеме — `undefined`. */
  private static draft(task: MyTask, read: MyTasksRead) {
    const kind = Object.values(KINDS).find((one) => one.taskKind === task.kind);
    return kind?.card(task, read);
  }

  /**
   * Дело из адреса, решение по которому принято, — у класса его вида. Вида
   * или ключа нет — `undefined`.
   */
  private static async settled(
    params: Params,
    read: MyTasksRead,
  ): Promise<Settled | undefined> {
    const { decidedKind, decidedKey } = params;
    if (decidedKind === undefined || decidedKey === undefined) return undefined;
    return KINDS[decidedKind].settled(
      decidedKey,
      params.alreadyDecided === true,
      read,
    );
  }

  /** Профили людей экрана одним чтением; отказ — никого. */
  private static async people(
    ids: readonly (string | undefined)[],
    read: MyTasksRead,
  ): Promise<readonly UserPublicView[]> {
    const userIds = [
      ...new Set(ids.filter((id): id is string => id !== undefined)),
    ];
    if (userIds.length === 0) return [];
    const users = await read(GetUsersByIdsUcDef, { userIds });
    return users.ok ? users.value : [];
  }

  /** Поле `person` человека; профиля нет — пусто. */
  private static personOf(
    people: readonly UserPublicView[],
    userId: string,
  ): { person?: PersonVo } {
    const user = people.find((one) => one.uuid === userId);
    return user === undefined ? {} : { person: ProfilePerson.of(user) };
  }

  /** Личный чат человека с ботом закрыт; профиля нет — нет. */
  private static directClosed(
    people: readonly UserPublicView[],
    userId: string,
  ): boolean {
    return (
      people.find((one) => one.uuid === userId)?.directChannel === 'blocked'
    );
  }
}
