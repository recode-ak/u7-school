import { describe, expect, test } from 'bun:test';
import { GetCourseUcDef } from '@o-scl/domain/course/contract';
import {
  AbandonUcDef,
  QuestionnaireErrors,
} from '@o-scl/domain/questionnaire/contract';
import {
  ApproveJoinRequestUcDef,
  ExcludeOutsiderUcDef,
  GroupParticipantErrors,
  KeepOutsiderUcDef,
} from '@o-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@o-scl/domain/user/contract';
import { ProfilePerson } from '@o-scl/fe-app';
import { movedTo } from '@o-scl/fe-app/testing';
import { MyTasksScreenDef } from '@o-scl/ui';
import { CoreErrors } from 'dmg-core';
import type { DataOf } from 'dmg-ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  ALIYA,
  ASKAR,
  BAUYRZHAN,
  CHINGIZ,
  JOINED_AT,
  JS_COURSE,
  JS_FORM,
  joinTask,
  outsiderTask,
  PY_FORM,
  profileOf,
  questionnaireTask,
  REQUESTED_AT,
  refuse,
  TasksWorld,
} from '../tasks-world.test-kit';

// «Мои задачи»: задачи и фактическую страницу отдаёт `listMyTasks` (порядок
// и сужение страницы — правило домена, его тесты); карточку заявки в группу
// код дочитывает у потоков (`getGroupJoinRequest` — момент подачи) и у
// профилей (`getUsersByIds` — одно чтение на экран). «Ждёт N дн.» —
// календарные дни по зоне места от подачи, а не прочитана — от открытия
// задачи. Решения — UC потоков: право и статус проверяет домен потоков,
// экран ловит его отказы «уже решено» и перечитывается с признаком. Строка
// итога прошлого нажатия — по делу из адреса (вид и ключ), сверенная чтением
// у владельца; задачу решённого дела реакция потоков могла ещё не закрыть —
// экран её не показывает и не считает. Участник без основания — второй вид
// дела: карточку дочитывает `getGroupOutsider` (момент входа и решение), «Ждёт»
// — от входа; «Исключить» и «Оставить» — UC потоков: «Оставить» с подтверждением, «Исключить» — шагом необязательного
// слова организатора вместо подтверждения; строка
// итога и «решение принято» — по статусу участника у владельца. Начатая
// анкета — третий вид: карточку дочитывают `getRespondentView` (сколько
// вопросов осталось) и `getCourse` (название курса); «Продолжить анкету» —
// переход на экран анкеты без UC, «Прервать анкету» — `abandon` с
// подтверждением, строки итога нет. Дело, чья анкета уже не в работе, экран
// не показывает и не считает. Тексты — снимки примеров.

type Params = {
  page?: number;
  decidedKind?: 'groupJoinRequest' | 'groupOutsider';
  decidedKey?: string;
  alreadyDecided?: boolean;
};

/** Адрес строки итога: решена заявка участника `participantId`. */
const decidedJoin = (participantId: string) =>
  ({ decidedKind: 'groupJoinRequest', decidedKey: participantId }) as const;

/** Адрес строки итога: решён участник без основания `participantId`. */
const decidedOutsider = (participantId: string) =>
  ({ decidedKind: 'groupOutsider', decidedKey: participantId }) as const;

const open = (kit: RuntimeKit, params: Params = {}, timeZone = 'Asia/Oral') =>
  kit.runtime.open(
    MyTasksScreenDef.at(params),
    RuntimeKit.options({ timeZone }),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const trace = requestTrace('r-act');

const act = (
  screen: Opened,
  action: string,
  confirmed?: boolean,
  input?: Record<string, unknown>,
) =>
  screen.act({
    action,
    revision: 1,
    trace,
    ...(confirmed === undefined ? {} : { confirmed }),
    ...(input === undefined ? {} : { input }),
  });

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const cardOf = (screen: Opened) =>
  (screen.view().data as DataOf<typeof MyTasksScreenDef>).card;

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

/** Три ждущие заявки: Алия, Бауыржан, Чингиз; профили есть у всех. */
const threeRequests = () =>
  new TasksWorld()
    .withRequest(ALIYA)
    .withRequest(BAUYRZHAN)
    .withRequest(CHINGIZ)
    .withPerson(ALIYA)
    .withPerson(BAUYRZHAN)
    .withPerson(CHINGIZ);

describe('«Мои задачи» — открытие', () => {
  test('карточка заявки: число дел, страница, подавший, момент подачи и дни ожидания; одно чтение профилей', async () => {
    const kit = threeRequests().kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      total: 3,
      page: 0,
      card: {
        kind: 'groupJoinRequest',
        participantId: ALIYA.participantId,
        userId: ALIYA.userId,
        person: ProfilePerson.of(profileOf(ALIYA)),
        requestedAt: REQUESTED_AT,
        waitingDays: 3,
        directClosed: false,
      },
    });
    expect(callsOf(kit, 'listMyTasks').map((call) => call.input)).toEqual([
      { page: 0 },
    ]);
    expect(
      callsOf(kit, 'getGroupJoinRequest').map((call) => call.input),
    ).toEqual([{ participantId: ALIYA.participantId }]);
    expect(callsOf(kit, 'getUsersByIds').map((call) => call.input)).toEqual([
      { userIds: [ALIYA.userId] },
    ]);
  });

  test('дел нет — число 0, страница 0, карточки нет', async () => {
    const screen = await open(new TasksWorld().kit());

    expect(screen.view().data).toStrictEqual({ total: 0, page: 0 });
  });

  test('номер за краем — страница из ответа домена', async () => {
    const screen = await open(threeRequests().kit(), { page: 7 });

    expect(screen.view().data).toMatchObject({ total: 3, page: 2 });
  });
});

describe('«Мои задачи» — закрытый личный чат подавшего', () => {
  test.each([
    ['закрыт (blocked)', 'blocked', true],
    ['открыт (open)', 'open', false],
  ] as const)(
    'личный чат %s — directClosed %s на карточке заявки',
    async (_, directChannel, directClosed) => {
      const kit = new TasksWorld()
        .withRequest(ALIYA)
        .withPerson(ALIYA, directChannel)
        .kit();

      const screen = await open(kit);

      expect(cardOf(screen)).toMatchObject({
        kind: 'groupJoinRequest',
        directClosed,
      });
    },
  );

  test('профиля нет — directClosed false', async () => {
    const kit = new TasksWorld().withRequest(ALIYA).kit();

    const screen = await open(kit);

    expect(cardOf(screen)).toMatchObject({ directClosed: false });
  });

  test('чтение профилей отказало — directClosed false, экран открыт', async () => {
    const kit = threeRequests().kit();
    kit.ucs.answer(
      GetUsersByIdsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(cardOf(screen)).toMatchObject({ directClosed: false });
  });
});

describe('«Мои задачи» — закрытый личный чат участника без основания', () => {
  test.each([
    ['закрыт (blocked)', 'blocked', true],
    ['открыт (open)', 'open', false],
    ['признака нет', undefined, false],
  ] as const)(
    'личный чат %s — directClosed на карточке участника',
    async (_, directChannel, directClosed) => {
      const kit = new TasksWorld()
        .withOutsider(ASKAR)
        .withPerson(ASKAR, directChannel)
        .kit();

      const screen = await open(kit);

      expect(cardOf(screen)).toMatchObject({
        kind: 'groupOutsider',
        directClosed,
      });
    },
  );

  test('профиля нет — directClosed false', async () => {
    const screen = await open(new TasksWorld().withOutsider(ASKAR).kit());

    expect(cardOf(screen)).toMatchObject({ directClosed: false });
  });

  test('чтение профилей отказало — directClosed false, экран открыт', async () => {
    const kit = new TasksWorld().withOutsider(ASKAR).withPerson(ASKAR).kit();
    kit.ucs.answer(
      GetUsersByIdsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(cardOf(screen)).toMatchObject({ directClosed: false });
  });
});

describe('«Мои задачи» — карточка заявки без части сведений', () => {
  test('профиля подавшего нет — карточка без человека', async () => {
    const screen = await open(new TasksWorld().withRequest(ALIYA).kit());

    expect(screen.view().data).toMatchObject({
      card: { kind: 'groupJoinRequest', userId: ALIYA.userId },
    });
    expect(cardOf(screen)).not.toHaveProperty('person');
  });

  test('чтение профилей отказало — карточка без человека, экран открыт', async () => {
    const kit = new TasksWorld().withRequest(ALIYA).withPerson(ALIYA).kit();
    kit.ucs.answer(
      GetUsersByIdsUcDef,
      refuse(CoreErrors.SERVER_INTERNAL.make()),
    );

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect(cardOf(screen)).not.toHaveProperty('person');
  });

  test('заявка не прочитана — без момента подачи, дни — от открытия задачи', async () => {
    const kit = new TasksWorld()
      .withTask(joinTask(ALIYA))
      .withPerson(ALIYA)
      .kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      total: 1,
      page: 0,
      card: {
        kind: 'groupJoinRequest',
        participantId: ALIYA.participantId,
        userId: ALIYA.userId,
        person: ProfilePerson.of(profileOf(ALIYA)),
        waitingDays: 2,
        directClosed: false,
      },
    });
  });
});

describe('«Мои задачи» — дни ожидания по зоне места', () => {
  // Подача — 23:30 по Уральску (18:30 UTC), сейчас — 00:30 следующего дня по
  // Уральску (19:30 UTC того же дня): в Уральске сутки сменились, в UTC — нет.
  const requestedAt = Date.UTC(2026, 11, 8, 18, 30);
  const now = Date.UTC(2026, 11, 8, 19, 30);

  test.each([
    ['Asia/Oral', 1],
    ['UTC', 0],
  ] as const)('зона %s — %i дн.', async (timeZone, days) => {
    const kit = new TasksWorld().withRequest(ALIYA, requestedAt).kit(() => now);

    const screen = await open(kit, {}, timeZone);

    expect(cardOf(screen)).toMatchObject({ waitingDays: days });
  });
});

describe('«Мои задачи» — дело, которое UI не умеет показать', () => {
  test.each([
    [
      'незнакомый вид',
      { ...joinTask(ALIYA), kind: 'wish.somethingNew', refs: {} },
    ],
    [
      'refs заявки не по схеме',
      { ...joinTask(ALIYA), refs: { participantId: ALIYA.participantId } },
    ],
    [
      'refs участника без основания не по схеме',
      { ...outsiderTask(ASKAR), refs: { participantId: ASKAR.participantId } },
    ],
  ])('%s — карточка other с днями от открытия задачи', async (_, task) => {
    const screen = await open(new TasksWorld().withTask(task).kit());

    expect(screen.view().data).toStrictEqual({
      total: 1,
      page: 0,
      card: { kind: 'other', waitingDays: 2 },
    });
  });
});

describe('«Мои задачи» — строка итога прошлого нажатия', () => {
  test.each([
    ['принята этим нажатием', 'approved', undefined, false],
    ['отклонена этим нажатием', 'declined', undefined, false],
    ['уже решена другим', 'approved', true, true],
  ] as const)(
    'заявка %s — исход, подавший и признак «уже»; профили — одним чтением',
    async (_, outcome, alreadyDecided, already) => {
      const kit = threeRequests().settle(ALIYA, outcome).kit();

      const screen = await open(kit, {
        ...decidedJoin(ALIYA.participantId),
        ...(alreadyDecided === undefined ? {} : { alreadyDecided }),
      });

      expect(screen.view().data).toMatchObject({
        total: 2,
        card: { participantId: BAUYRZHAN.participantId },
        decided: {
          kind: 'groupJoinRequest',
          outcome,
          person: ProfilePerson.of(profileOf(ALIYA)),
          already,
        },
      });
      expect(callsOf(kit, 'getUsersByIds').map((call) => call.input)).toEqual([
        { userIds: [BAUYRZHAN.userId, ALIYA.userId] },
      ]);
    },
  );

  test('решённая без профиля подавшего — строка итога без человека', async () => {
    const kit = new TasksWorld()
      .withRequest(ALIYA)
      .settle(ALIYA, 'declined')
      .kit();

    const screen = await open(kit, decidedJoin(ALIYA.participantId));

    expect(screen.view().data).toStrictEqual({
      total: 0,
      page: 0,
      decided: {
        kind: 'groupJoinRequest',
        outcome: 'declined',
        already: false,
      },
    });
  });

  test.each([
    ['заявка ещё ждёт', threeRequests(), decidedJoin(ALIYA.participantId)],
    ['заявка не прочитана', threeRequests(), decidedJoin(CHINGIZ.taskId)],
    [
      'ключ без вида',
      threeRequests().settleLate(ALIYA, 'approved'),
      { decidedKey: ALIYA.participantId },
    ],
  ] as const)(
    '%s — строки итога нет, дел столько же',
    async (_, world, params) => {
      const screen = await open(world.kit(), params);

      expect(screen.view().data).toMatchObject({ total: 3 });
      expect(screen.view().data).not.toHaveProperty('decided');
    },
  );
});

describe('«Мои задачи» — реакция потоков ещё не закрыла задачу решённого дела', () => {
  // Задачу закрывает реакция потоков на решение, а шина доставляет событие,
  // не дожидаясь обработчиков: экран после нажатия может перечитать список
  // раньше. Дело из адреса уже не ждёт — его карточки нет, в счёт оно не
  // входит, на его месте — соседняя.
  test.each([
    [
      'первое из трёх — на его месте следующее',
      threeRequests().settleLate(ALIYA, 'approved'),
      ALIYA,
      0,
      { total: 2, page: 0, card: BAUYRZHAN },
    ],
    [
      'последнее из трёх — на его месте предыдущее',
      threeRequests().settleLate(CHINGIZ, 'declined'),
      CHINGIZ,
      2,
      { total: 2, page: 1, card: BAUYRZHAN },
    ],
    [
      'единственное — дел нет',
      new TasksWorld().withRequest(ALIYA).settleLate(ALIYA, 'approved'),
      ALIYA,
      0,
      { total: 0, page: 0, card: undefined },
    ],
  ] as const)('%s', async (_, world, decided, page, expected) => {
    const screen = await open(world.kit(), {
      page,
      ...decidedJoin(decided.participantId),
    });

    const data = screen.view().data as DataOf<typeof MyTasksScreenDef>;
    expect({ total: data.total, page: data.page }).toEqual({
      total: expected.total,
      page: expected.page,
    });
    expect(
      data.card?.kind === 'groupJoinRequest'
        ? data.card.participantId
        : data.card,
    ).toBe(expected.card?.participantId);
    expect(data.decided).toMatchObject({ kind: 'groupJoinRequest' });
  });
});

describe('«Мои задачи» — решение на карточке', () => {
  test('«Принять» без подтверждения: approveJoinRequest с участником из задачи; переход — та же страница со строкой итога', async () => {
    const kit = threeRequests().kit();
    const screen = await open(kit, { page: 1 });

    const outcome = await act(screen, 'approve');

    expect(
      callsOf(kit, 'approveJoinRequest').map((call) => call.input),
    ).toEqual([{ participantId: BAUYRZHAN.participantId }]);
    expect(outcome).toEqual(
      movedTo('myTasks', { page: 1, ...decidedJoin(BAUYRZHAN.participantId) }),
    );
  });

  test('«Отклонить»: отдельного подтверждения нет — без ввода UC не вызван, исход шага — запрос поля', async () => {
    const kit = threeRequests().kit();
    const screen = await open(kit);

    const asked = await act(screen, 'decline');

    expect(asked).toMatchObject({ kind: 'rejected' });
    expect(callsOf(kit, 'declineJoinRequest')).toEqual([]);
  });

  test('«Отклонить» со словом: declineJoinRequest с участником из задачи и note; переход — та же страница со строкой итога', async () => {
    const kit = threeRequests().kit();
    const screen = await open(kit);

    const outcome = await act(screen, 'decline', undefined, {
      note: 'Набор в январе',
    });

    expect(
      callsOf(kit, 'declineJoinRequest').map((call) => call.input),
    ).toEqual([{ participantId: ALIYA.participantId, note: 'Набор в январе' }]);
    expect(outcome).toEqual(
      movedTo('myTasks', { page: 0, ...decidedJoin(ALIYA.participantId) }),
    );
  });

  test('«Отклонить» без слова («След.» на шаге поля): declineJoinRequest без note', async () => {
    const kit = threeRequests().kit();
    const screen = await open(kit);

    await act(screen, 'decline', undefined, {});

    expect(
      callsOf(kit, 'declineJoinRequest').map((call) => call.input),
    ).toEqual([{ participantId: ALIYA.participantId }]);
  });

  test.each([
    ['REQUEST_NOT_PENDING', GroupParticipantErrors.REQUEST_NOT_PENDING.make()],
    [
      'NOT_FOUND',
      GroupParticipantErrors.NOT_FOUND.make({
        participantId: ALIYA.participantId,
      }),
    ],
  ])(
    'отказ %s перехвачен: переход — та же страница с признаком «уже решено»',
    async (_, error) => {
      const kit = threeRequests().kit();
      kit.ucs.answer(ApproveJoinRequestUcDef, refuse(error));
      const screen = await open(kit);

      const outcome = await act(screen, 'approve');

      expect(outcome).toEqual(
        movedTo('myTasks', {
          page: 0,
          ...decidedJoin(ALIYA.participantId),
          alreadyDecided: true,
        }),
      );
    },
  );
});

describe('«Мои задачи» — какие действия видны', () => {
  test.each([
    ['дел нет', new TasksWorld(), 0, ['mainMenu']],
    [
      'незнакомое дело — без решения и профиля',
      new TasksWorld().withTask({ ...joinTask(ALIYA), kind: 'wish.other' }),
      0,
      ['mainMenu'],
    ],
    [
      'первая из трёх — без «Пред.»',
      threeRequests(),
      0,
      ['approve', 'decline', 'profile', 'next', 'mainMenu'],
    ],
    [
      'средняя из трёх — листание в обе стороны',
      threeRequests(),
      1,
      ['approve', 'decline', 'profile', 'prev', 'next', 'mainMenu'],
    ],
    [
      'последняя из трёх — без «След.»',
      threeRequests(),
      2,
      ['approve', 'decline', 'profile', 'prev', 'mainMenu'],
    ],
    [
      'профиля нет — без «Профиля»',
      new TasksWorld().withRequest(ALIYA),
      0,
      ['approve', 'decline', 'mainMenu'],
    ],
    [
      'участник без основания — «Исключить», «Оставить» и «Профиль», без решения заявки',
      new TasksWorld().withOutsider(ASKAR).withPerson(ASKAR),
      0,
      ['exclude', 'keep', 'profile', 'mainMenu'],
    ],
    [
      'участник без профиля — без «Профиля»',
      new TasksWorld().withOutsider(ASKAR),
      0,
      ['exclude', 'keep', 'mainMenu'],
    ],
  ] as const)('%s', async (_, world, page, names) => {
    const screen = await open(world.kit(), { page });

    expect(actionNames(screen)).toEqual([...names]);
  });
});

describe('«Мои задачи» — двери', () => {
  test.each([
    ['profile', movedTo('profile', { userId: BAUYRZHAN.userId })],
    ['prev', movedTo('myTasks', { page: 0 })],
    ['next', movedTo('myTasks', { page: 2 })],
    ['mainMenu', { kind: 'exited', exit: 'mainMenu' }],
  ] as const)('«%s» → цель', async (action, expected) => {
    // Строка итога прошлого нажатия в адресе: листание её не переносит.
    const screen = await open(threeRequests().kit(), {
      page: 1,
      ...decidedJoin(ALIYA.participantId),
    });

    expect(await act(screen, action)).toEqual(expected);
  });
});

/** Участник без основания Аскар, следом — заявка Бауыржана; профили есть у обоих. */
const outsiderThenRequest = () =>
  new TasksWorld()
    .withOutsider(ASKAR)
    .withRequest(BAUYRZHAN)
    .withPerson(ASKAR)
    .withPerson(BAUYRZHAN);

describe('«Мои задачи» — карточка участника без основания', () => {
  test('участник, человек, момент входа и дни от входа по зоне места; одно чтение участника и одно — профилей', async () => {
    const kit = new TasksWorld().withOutsider(ASKAR).withPerson(ASKAR).kit();

    const screen = await open(kit);

    // Вход 02.12 14:35 по Уральску, сейчас 11.12 12:00 по Уральску: 9 дн.
    expect(screen.view().data).toStrictEqual({
      total: 1,
      page: 0,
      card: {
        kind: 'groupOutsider',
        participantId: ASKAR.participantId,
        userId: ASKAR.userId,
        person: ProfilePerson.of(profileOf(ASKAR)),
        since: JOINED_AT,
        waitingDays: 9,
        directClosed: false,
      },
    });
    expect(callsOf(kit, 'getGroupOutsider').map((call) => call.input)).toEqual([
      { participantId: ASKAR.participantId },
    ]);
    expect(callsOf(kit, 'getGroupJoinRequest')).toEqual([]);
    expect(callsOf(kit, 'getUsersByIds').map((call) => call.input)).toEqual([
      { userIds: [ASKAR.userId] },
    ]);
  });

  test('участник не прочитан — без момента входа, дни — от открытия задачи', async () => {
    const kit = new TasksWorld()
      .withTask(outsiderTask(ASKAR))
      .withPerson(ASKAR)
      .kit();

    const screen = await open(kit);

    // Открыта 09.12 10:00 по Уральску: 2 дн.
    expect(screen.view().data).toStrictEqual({
      total: 1,
      page: 0,
      card: {
        kind: 'groupOutsider',
        participantId: ASKAR.participantId,
        userId: ASKAR.userId,
        person: ProfilePerson.of(profileOf(ASKAR)),
        waitingDays: 2,
        directClosed: false,
      },
    });
  });
});

describe('«Мои задачи» — решение по участнику без основания', () => {
  test('«Оставить» — сначала подтверждение, UC не вызван', async () => {
    const kit = outsiderThenRequest().kit();
    const screen = await open(kit);

    const asked = await act(screen, 'keep');

    expect(asked).toMatchObject({ kind: 'confirm' });
    expect(callsOf(kit, 'keepOutsider')).toEqual([]);
  });

  test('«Исключить»: отдельного подтверждения нет — без ввода UC не вызван, исход шага — запрос поля', async () => {
    const kit = outsiderThenRequest().kit();
    const screen = await open(kit);

    const asked = await act(screen, 'exclude');

    expect(asked).toMatchObject({ kind: 'rejected' });
    expect(callsOf(kit, 'excludeOutsider')).toEqual([]);
  });

  test('«Оставить» с подтверждением: keepOutsider с участником из задачи; переход — та же страница со строкой итога участника', async () => {
    const kit = new TasksWorld()
      .withRequest(BAUYRZHAN)
      .withOutsider(ASKAR)
      .kit();
    const screen = await open(kit, { page: 1 });

    const outcome = await act(screen, 'keep', true);

    expect(callsOf(kit, 'keepOutsider').map((call) => call.input)).toEqual([
      { participantId: ASKAR.participantId },
    ]);
    expect(outcome).toEqual(
      movedTo('myTasks', { page: 1, ...decidedOutsider(ASKAR.participantId) }),
    );
  });

  test('«Исключить» со словом: excludeOutsider с участником из задачи и note; переход — та же страница со строкой итога участника', async () => {
    const kit = new TasksWorld()
      .withRequest(BAUYRZHAN)
      .withOutsider(ASKAR)
      .kit();
    const screen = await open(kit, { page: 1 });

    const outcome = await act(screen, 'exclude', undefined, {
      note: 'Поток закончился в мае',
    });

    expect(callsOf(kit, 'excludeOutsider').map((call) => call.input)).toEqual([
      { participantId: ASKAR.participantId, note: 'Поток закончился в мае' },
    ]);
    expect(outcome).toEqual(
      movedTo('myTasks', { page: 1, ...decidedOutsider(ASKAR.participantId) }),
    );
  });

  test('«Исключить» без слова («След.» на шаге поля): excludeOutsider без note', async () => {
    const kit = outsiderThenRequest().kit();
    const screen = await open(kit);

    await act(screen, 'exclude', undefined, {});

    expect(callsOf(kit, 'excludeOutsider').map((call) => call.input)).toEqual([
      { participantId: ASKAR.participantId },
    ]);
  });

  test.each([
    [
      'exclude',
      'NOT_OUTSIDER',
      ExcludeOutsiderUcDef,
      GroupParticipantErrors.NOT_OUTSIDER.make(),
    ],
    [
      'keep',
      'NOT_OUTSIDER',
      KeepOutsiderUcDef,
      GroupParticipantErrors.NOT_OUTSIDER.make(),
    ],
    [
      'keep',
      'HAS_BASIS',
      KeepOutsiderUcDef,
      GroupParticipantErrors.HAS_BASIS.make(),
    ],
    [
      'exclude',
      'NOT_FOUND',
      ExcludeOutsiderUcDef,
      GroupParticipantErrors.NOT_FOUND.make({
        participantId: ASKAR.participantId,
      }),
    ],
  ] as const)(
    '«%s», отказ %s перехвачен: та же страница с признаком «уже решено»',
    async (action, _, uc, error) => {
      const kit = outsiderThenRequest().kit();
      kit.ucs.answer(uc, refuse(error));
      const screen = await open(kit);

      const outcome =
        action === 'exclude'
          ? await act(screen, action, undefined, {})
          : await act(screen, action, true);

      expect(outcome).toEqual(
        movedTo('myTasks', {
          page: 0,
          ...decidedOutsider(ASKAR.participantId),
          alreadyDecided: true,
        }),
      );
    },
  );

  test('«Профиль» — профиль участника карточки', async () => {
    const screen = await open(
      new TasksWorld().withOutsider(ASKAR).withPerson(ASKAR).kit(),
    );

    expect(await act(screen, 'profile')).toEqual(
      movedTo('profile', { userId: ASKAR.userId }),
    );
  });
});

describe('«Мои задачи» — строка итога по участнику без основания', () => {
  test.each([
    ['исключён этим нажатием', 'excluded', undefined, 'excluded', false],
    ['оставлен этим нажатием', 'kept', undefined, 'kept', false],
    ['исключён другим', 'excluded', true, 'excluded', true],
    ['оставлен другим', 'kept', true, 'kept', true],
    [
      'вышел или получил основание, нажатие отказало',
      'gone',
      true,
      'gone',
      true,
    ],
  ] as const)(
    'участник %s — исход, человек и признак «уже»; профили — одним чтением с карточкой',
    async (_, status, alreadyDecided, outcome, already) => {
      const kit = outsiderThenRequest().settleOutsider(ASKAR, status).kit();

      const screen = await open(kit, {
        ...decidedOutsider(ASKAR.participantId),
        ...(alreadyDecided === undefined ? {} : { alreadyDecided }),
      });

      expect(screen.view().data).toMatchObject({
        total: 1,
        card: { participantId: BAUYRZHAN.participantId },
        decided: {
          kind: 'groupOutsider',
          outcome,
          person: ProfilePerson.of(profileOf(ASKAR)),
          already,
        },
      });
      expect(callsOf(kit, 'getUsersByIds').map((call) => call.input)).toEqual([
        { userIds: [BAUYRZHAN.userId, ASKAR.userId] },
      ]);
    },
  );

  test.each([
    [
      'вышел, а нажатие прошло',
      outsiderThenRequest().settleOutsider(ASKAR, 'gone'),
      decidedOutsider(ASKAR.participantId),
      1,
    ],
    [
      'ещё в списке',
      outsiderThenRequest(),
      decidedOutsider(ASKAR.participantId),
      2,
    ],
    [
      'ещё в списке, «уже решено»',
      outsiderThenRequest(),
      { ...decidedOutsider(ASKAR.participantId), alreadyDecided: true },
      2,
    ],
    [
      'не прочитан',
      outsiderThenRequest(),
      decidedOutsider(CHINGIZ.participantId),
      2,
    ],
  ] as const)('%s — строки итога нет', async (_, world, params, total) => {
    const screen = await open(world.kit(), params);

    expect(screen.view().data).toMatchObject({ total });
    expect(screen.view().data).not.toHaveProperty('decided');
  });

  test('вид решает строку итога: у участника принята заявка, решено дело участника — строка «оставлен», заявку не читают', async () => {
    const kit = new TasksWorld()
      .withRequest(ALIYA)
      .settle(ALIYA, 'approved')
      .withOutsider(ALIYA)
      .settleOutsider(ALIYA, 'kept')
      .withRequest(BAUYRZHAN)
      .kit();

    const screen = await open(kit, decidedOutsider(ALIYA.participantId));

    expect(screen.view().data).toMatchObject({
      decided: { kind: 'groupOutsider', outcome: 'kept', already: false },
    });
    expect(
      callsOf(kit, 'getGroupJoinRequest').map((call) => call.input),
    ).toEqual([{ participantId: BAUYRZHAN.participantId }]);
  });
});

describe('«Мои задачи» — задача только что решённого участника ещё открыта', () => {
  test.each([
    ['оставлен', 'kept'],
    ['вышел', 'gone'],
  ] as const)(
    'участник %s, задача в выдаче — его карточки нет, в счёт не входит',
    async (_, status) => {
      const kit = outsiderThenRequest().settleOutsiderLate(ASKAR, status).kit();

      const screen = await open(kit, decidedOutsider(ASKAR.participantId));

      expect(screen.view().data).toMatchObject({
        total: 1,
        page: 0,
        card: {
          kind: 'groupJoinRequest',
          participantId: BAUYRZHAN.participantId,
        },
      });
    },
  );
});

describe('«Мои задачи» — карточка начатой анкеты', () => {
  test('курс, сколько вопросов осталось и сколько всего; чтения анкеты и курса, профили не читаются', async () => {
    const kit = new TasksWorld()
      .withQuestionnaire(JS_FORM, { index: 8, total: 10 })
      .kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      total: 1,
      page: 0,
      card: {
        kind: 'questionnaireComplete',
        questionnaireId: JS_FORM.questionnaireId,
        course: JS_COURSE.title,
        remaining: 3,
        total: 10,
      },
    });
    expect(callsOf(kit, 'getRespondentView').map((call) => call.input)).toEqual(
      [{ questionnaireId: JS_FORM.questionnaireId }],
    );
    expect(callsOf(kit, 'getCourse').map((call) => call.input)).toEqual([
      { courseId: JS_COURSE.courseId },
    ]);
    expect(callsOf(kit, 'getUsersByIds')).toEqual([]);
  });

  test('курса в деле нет — карточка без курса, курс не читается', async () => {
    const kit = new TasksWorld()
      .withQuestionnaire(JS_FORM, { withCourse: false })
      .kit();

    const screen = await open(kit);

    expect(cardOf(screen)).not.toHaveProperty('course');
    expect(callsOf(kit, 'getCourse')).toEqual([]);
  });

  test('чтение курса отказало — карточка без курса, экран открыт', async () => {
    const kit = new TasksWorld().withQuestionnaire(JS_FORM).kit();
    kit.ucs.answer(GetCourseUcDef, refuse(CoreErrors.SERVER_INTERNAL.make()));

    const screen = await open(kit);

    expect(cardOf(screen)).toMatchObject({ kind: 'questionnaireComplete' });
    expect(cardOf(screen)).not.toHaveProperty('course');
  });

  test('refs не по схеме — карточка незнакомого дела', async () => {
    const task = {
      ...questionnaireTask(JS_FORM),
      refs: { questionnaireId: 'не-uuid' },
    };

    const screen = await open(new TasksWorld().withTask(task).kit());

    expect(cardOf(screen)).toEqual({ kind: 'other', waitingDays: 2 });
  });

  test('анкеты на два курса — два дела', async () => {
    const screen = await open(
      new TasksWorld()
        .withQuestionnaire(JS_FORM)
        .withQuestionnaire(PY_FORM)
        .kit(),
      { page: 1 },
    );

    const data = screen.view().data as DataOf<typeof MyTasksScreenDef>;
    expect([data.total, data.page, data.card]).toEqual([
      2,
      1,
      expect.objectContaining({ questionnaireId: PY_FORM.questionnaireId }),
    ]);
  });
});

describe('«Мои задачи» — анкета уже не в работе, задача ещё открыта', () => {
  // Задачу закрывает реакция анкет на завершение или прерывание; пропущенную
  // реакцию чинит сверка. Пока задача открыта, экран её не показывает и не
  // считает: на её месте — соседняя.
  test.each([
    [
      'первое из двух завершено — на его месте следующее',
      new TasksWorld()
        .withQuestionnaire(JS_FORM)
        .withRequest(BAUYRZHAN)
        .finishLate(JS_FORM, 'completed'),
      0,
      { total: 1, page: 0, kind: 'groupJoinRequest' },
    ],
    [
      'последнее из двух прервано — на его месте предыдущее',
      new TasksWorld()
        .withRequest(BAUYRZHAN)
        .withQuestionnaire(JS_FORM)
        .finishLate(JS_FORM, 'abandoned'),
      1,
      { total: 1, page: 0, kind: 'groupJoinRequest' },
    ],
    [
      'анкеты нет у владельца — дела нет',
      new TasksWorld().withTask(questionnaireTask(JS_FORM)),
      0,
      { total: 0, page: 0, kind: undefined },
    ],
    [
      'два подряд не в работе — оба не в счёте',
      new TasksWorld()
        .withQuestionnaire(JS_FORM)
        .withQuestionnaire(PY_FORM)
        .withRequest(BAUYRZHAN)
        .finishLate(JS_FORM, 'completed')
        .finishLate(PY_FORM, 'abandoned'),
      0,
      { total: 1, page: 0, kind: 'groupJoinRequest' },
    ],
  ] as const)('%s', async (_, world, page, expected) => {
    const screen = await open(world.kit(), { page });

    const data = screen.view().data as DataOf<typeof MyTasksScreenDef>;
    expect({
      total: data.total,
      page: data.page,
      kind: data.card?.kind,
    }).toEqual(expected);
  });
});

describe('«Мои задачи» — «Продолжить» и «Прервать» анкету', () => {
  test('«Продолжить анкету» — экран анкеты карточки, UC не вызван', async () => {
    const kit = new TasksWorld().withQuestionnaire(JS_FORM).kit();
    const screen = await open(kit);

    const outcome = await act(screen, 'continueQuestionnaire');

    expect(outcome).toEqual(
      movedTo('questionnaire', { questionnaireId: JS_FORM.questionnaireId }),
    );
    expect(callsOf(kit, 'abandon')).toEqual([]);
  });

  test('«Прервать анкету» — сначала подтверждение, UC не вызван', async () => {
    const kit = new TasksWorld().withQuestionnaire(JS_FORM).kit();
    const screen = await open(kit);

    const asked = await act(screen, 'abandonQuestionnaire');

    expect(asked).toMatchObject({ kind: 'confirm' });
    expect(callsOf(kit, 'abandon')).toEqual([]);
  });

  test('«Прервать анкету» с подтверждением: abandon с анкетой из задачи; та же страница перечитана — без строки итога, на месте анкеты соседнее дело', async () => {
    const kit = new TasksWorld()
      .withRequest(BAUYRZHAN)
      .withQuestionnaire(JS_FORM)
      .withPerson(BAUYRZHAN)
      .kit();
    const screen = await open(kit, { page: 1 });

    const outcome = await act(screen, 'abandonQuestionnaire', true);

    expect(callsOf(kit, 'abandon').map((call) => call.input)).toEqual([
      { questionnaireId: JS_FORM.questionnaireId },
    ]);
    // Переход на тот же адрес — экран перечитан на месте.
    expect(outcome).toMatchObject({ kind: 'stayed' });
    const data = screen.view().data as DataOf<typeof MyTasksScreenDef>;
    expect([data.total, data.page, data.card?.kind, data.decided]).toEqual([
      1,
      0,
      'groupJoinRequest',
      undefined,
    ]);
  });

  test('«Прервать» на завершённой анкете: NOT_ACTIVE перехвачен — та же страница без строки итога, карточки анкеты нет', async () => {
    const world = new TasksWorld().withQuestionnaire(JS_FORM);
    const kit = world.kit();
    const screen = await open(kit, { page: 0 });
    // Анкету завершили в другом месте, пока карточка была на экране; задача
    // ещё открыта.
    world.finishLate(JS_FORM, 'completed');
    kit.ucs.answer(AbandonUcDef, refuse(QuestionnaireErrors.NOT_ACTIVE.make()));

    const outcome = await act(screen, 'abandonQuestionnaire', true);

    expect(outcome).toMatchObject({ kind: 'stayed' });
    const data = screen.view().data as DataOf<typeof MyTasksScreenDef>;
    expect([data.total, data.page, data.card, data.decided]).toEqual([
      0,
      0,
      undefined,
      undefined,
    ]);
  });
});

describe('«Мои задачи» — действия у карточки анкеты', () => {
  test.each([
    [
      'анкета — «Продолжить», «Прервать», листание; без решений потоков и «Профиля»',
      new TasksWorld()
        .withQuestionnaire(JS_FORM)
        .withRequest(BAUYRZHAN)
        .withPerson(BAUYRZHAN),
      0,
      ['continueQuestionnaire', 'abandonQuestionnaire', 'next', 'mainMenu'],
    ],
    [
      'заявка рядом с анкетой — без кнопок анкеты',
      new TasksWorld()
        .withQuestionnaire(JS_FORM)
        .withRequest(BAUYRZHAN)
        .withPerson(BAUYRZHAN),
      1,
      ['approve', 'decline', 'profile', 'prev', 'mainMenu'],
    ],
  ] as const)('%s', async (_, world, page, names) => {
    const screen = await open(world.kit(), { page });

    expect(actionNames(screen)).toEqual([...names]);
  });
});
