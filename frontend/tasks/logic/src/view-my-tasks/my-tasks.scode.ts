import {
  ListMyTasksUcDef,
  type MyTasksPage,
} from '@o-scl/domain/task/contract';
import {
  GetUsersByIdsUcDef,
  type UserPublicView,
} from '@o-scl/domain/user/contract';
import { CardGuard, ProfilePerson, Visible } from '@o-scl/fe-app';
import { LocalZone } from '@o-scl/kernel';
import {
  MyTasksScreenDef,
  type PersonVo,
  ProfileScreenDef,
  QuestionnaireScreenDef,
} from '@o-scl/ui';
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
import {
  type CardDraft,
  type CardRead,
  type DecidableTaskKind,
  type DecidedKind,
  type MyTask,
  type MyTaskCard,
  type MyTaskKind,
  type MyTasksRead,
  NOT_WAITING,
  type Settled,
} from './my-tasks.types';
import { OutsiderCard } from './outsider-card';
import { QuestionnaireCard } from './questionnaire-card';

type Screen = typeof MyTasksScreenDef;
type Data = DataOf<Screen>;
type Params = ParamsOf<Screen>;

const DAY_MS = 86_400_000;

/** Виды дел со строкой итога: вид адреса строки итога → его код. */
const DECIDABLE: Readonly<Record<DecidedKind, DecidableTaskKind>> = {
  groupJoinRequest: new JoinRequestCard(),
  groupOutsider: new OutsiderCard(),
};

/** Виды дел, которые экран умеет показать. */
const KINDS: readonly MyTaskKind[] = [
  ...Object.values(DECIDABLE),
  new QuestionnaireCard(),
];

/** Карточка дела с человеком (заявка, участник). */
type PersonCard = Extract<MyTaskCard, { kind: DecidedKind }>;

/** Карточка дела с человеком или ничего. */
const personCardOf = (data: Data): PersonCard | undefined =>
  data.card?.kind === 'groupJoinRequest' || data.card?.kind === 'groupOutsider'
    ? data.card
    : undefined;

/** Карточка с человеком из данных шага; у других дел решения и профиля нет — их прячет доступность. */
const personCard = (data: Data): PersonCard =>
  CardGuard.required(personCardOf(data), 'myTasks', 'карточки дела');

/** Карточка анкеты из данных шага; у других дел кнопок анкеты нет — их прячет доступность. */
const questionnaireCard = (data: Data) =>
  CardGuard.required(
    data.card?.kind === 'questionnaireComplete' ? data.card : undefined,
    'myTasks',
    'карточки анкеты',
  );

/** Та же страница без строки итога: на месте прерванной анкеты — соседнее дело. */
const samePage = ({ data }: { readonly data: Data }): Transition =>
  MyTasksScreenDef.at({ page: data.page });

/** Страница «Моих задач» с карточкой, дочитанной у владельца. */
type ShownPage = Omit<MyTasksPage, 'task'> & {
  readonly task?: MyTask;
  /** Черновик карточки задачи; вид не знаком или `refs` не по схеме — нет. */
  readonly draft?: CardDraft;
};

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
 * группу, `OutsiderCard` — участник без основания; отказ — без момента;
 * `QuestionnaireCard` — начатая анкета: курс и сколько вопросов осталось), людей
 * карточки и решённого дела — одним `getUsersByIds` (нет профиля или отказ —
 * без человека). Задача вида, которого код не знает, или `refs` не по схеме —
 * карточка `other`. «Ждёт» — календарные дни по зоне места от начала дела, не
 * прочитано — от открытия задачи. Строка итога — по делу из адреса (вид и
 * ключ) у класса его вида: решение принято — исход, ждёт или не прочитано —
 * строки нет. Задачу решённого дела и дела, которое у владельца уже не ждёт
 * (анкета не в работе), экран не показывает и не считает, даже если реакция
 * владельца её ещё не закрыла. Решения — UC потоков, их отказы «уже решено»
 * перехвачены: переход — та же страница с признаком. Анкету продолжают на её
 * экране, прерывают `abandon` (отказ «уже завершена» перехвачен): переход —
 * та же страница без строки итога. Часы — `now`, у сборки — системные.
 *
 * @see ./my-tasks.scode.test.ts
 */
export class MyTasksScreenCode extends ScreenCode<Screen> {
  override readonly actions: ActionSteps<Screen> = {
    approve: decide('groupJoinRequest'),
    decline: decideWithNote('groupJoinRequest'),
    exclude: decideWithNote('groupOutsider'),
    keep: decide('groupOutsider'),
    continueQuestionnaire: {
      done: ({ data }) =>
        QuestionnaireScreenDef.at({
          questionnaireId: questionnaireCard(data).questionnaireId,
        }),
    },
    abandonQuestionnaire: {
      command: ({ data }) => ({
        questionnaireId: questionnaireCard(data).questionnaireId,
      }),
      done: samePage,
      caught: samePage,
    },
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
    continueQuestionnaire: ({ data }) =>
      Visible.when(data.card?.kind === 'questionnaireComplete'),
    abandonQuestionnaire: ({ data }) =>
      Visible.when(data.card?.kind === 'questionnaireComplete'),
    profile: ({ data }) =>
      Visible.when(personCardOf(data)?.person !== undefined),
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
    const { total, page, task, draft } = mine.value;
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
                    draft.userId === undefined
                      ? {}
                      : MyTasksScreenCode.personOf(people, draft.userId),
                    waitingDays(draft.since ?? task.openedAt),
                    draft.userId !== undefined &&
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
   * Страница задач с карточкой, без задач, которые уже не ждут: дела,
   * решённого прошлым нажатием (его задачу закрывает реакция владельца, а
   * шина не ждёт обработчиков — перечитывание после нажатия может её
   * опередить), и дела, которое у владельца уже не ждёт (анкета не в работе).
   * Такая задача не в счёте, на её месте — соседняя: следующая, за последней —
   * предыдущая; не ждёт и соседняя — следующая за ней.
   */
  private static async page(
    asked: number,
    settled: Settled | undefined,
    read: MyTasksRead,
  ): Promise<Result<ShownPage, DomainError>> {
    const mine = await read(ListMyTasksUcDef, { page: asked });
    if (!mine.ok) return mine;
    const { total, page } = mine.value;
    let skipped = 0;
    let task = mine.value.task;
    for (let at = page; task !== undefined; ) {
      const draft = await MyTasksScreenCode.draft(task, settled, read);
      if (draft !== NOT_WAITING) {
        return ok(MyTasksScreenCode.shown(total - skipped, page, task, draft));
      }
      skipped += 1;
      at += 1;
      if (at >= total) break;
      const next = await read(ListMyTasksUcDef, { page: at });
      if (!next.ok) return next;
      task = next.value.task;
    }
    for (let at = page - 1; at >= 0; at -= 1) {
      const previous = await read(ListMyTasksUcDef, { page: at });
      if (!previous.ok) return previous;
      const before = previous.value.task;
      if (before === undefined) break;
      const draft = await MyTasksScreenCode.draft(before, settled, read);
      if (draft !== NOT_WAITING) {
        return ok(MyTasksScreenCode.shown(total - skipped, at, before, draft));
      }
      skipped += 1;
    }
    return ok({ total: total - skipped, page: 0 });
  }

  /** Страница с задачей и черновиком её карточки (нет черновика — карточка `other`). */
  private static shown(
    total: number,
    page: number,
    task: MyTask,
    draft: CardDraft | undefined,
  ): ShownPage {
    return { total, page, task, ...(draft === undefined ? {} : { draft }) };
  }

  /**
   * Карточка задачи у класса её вида; вид не знаком или `refs` не по схеме —
   * `undefined`; задача решённого прошлым нажатием дела или дела, которое у
   * владельца уже не ждёт, — `NOT_WAITING`.
   */
  private static async draft(
    task: MyTask,
    settled: Settled | undefined,
    read: MyTasksRead,
  ): Promise<CardRead> {
    if (task.kind === settled?.taskKind && task.key === settled.key) {
      return NOT_WAITING;
    }
    const kind = KINDS.find((one) => one.taskKind === task.kind);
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
    return DECIDABLE[decidedKind].settled(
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
