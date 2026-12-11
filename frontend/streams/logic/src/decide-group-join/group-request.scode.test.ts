import { describe, expect, test } from 'bun:test';
import { ApproveJoinRequestUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ProfilePerson } from '@u7-scl/fe-app';
import { movedTo } from '@u7-scl/fe-app/testing';
import { GROUP_REQUEST_TEXTS, GroupRequestScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  APPLICANT,
  APPLICANT_NAME,
  APPLICANT_NICK,
  GroupWorld,
  ORGANIZER,
  PARTICIPANT,
  profileOf,
  REQUESTED_AT,
  type RequestStatus,
} from '../streams-group-world.test-kit';
import { refuse, subjectContext } from '../streams-world.test-kit';

// Экран заявки в группу студентов: данные — заявка из
// `getGroupJoinRequest`, имя и ник подавшего — из `getUsersByIds`; решена —
// строка итога `decisionLabel`, действий нет. «Принять» — `approveJoinRequest`
// без подтверждения, «Отклонить» — `declineJoinRequest` с необязательным словом
// организатора из поля `note` (шаг поля — и есть подтверждение); оба
// оставляют на том же адресе и перечитывают. `directClosed` — личный чат
// подавшего с ботом закрыт (`directChannel: 'blocked'` из `getUsersByIds`). Право решать и состояние заявки
// проверяет домен (его тесты): экран ловит его отказы `REQUEST_NOT_PENDING` и
// `NOT_FOUND` и перечитывает, но сам не пересчитывает ни право, ни основания
// (TST-08). Тексты вида — `group-request.view.test.ts`.

const trace = requestTrace('r-act');

const APPROVED_LABEL = GROUP_REQUEST_TEXTS.approved;
const DECLINED_LABEL = GROUP_REQUEST_TEXTS.declined;

/** Мир с заявкой и профилем подавшего (имя и ник). */
const world = (status: RequestStatus = 'pending') =>
  new GroupWorld()
    .withRequest({ status })
    .withPerson(APPLICANT, APPLICANT_NAME, APPLICANT_NICK);

const open = (kit: RuntimeKit, participantId = PARTICIPANT) =>
  kit.runtime.open(
    GroupRequestScreenDef.at({ participantId }),
    RuntimeKit.options(subjectContext(ORGANIZER)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const actionOf = (screen: Opened, name: string) =>
  screen.view().actions.find((action) => action.name === name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

describe('экран заявки — данные', () => {
  test('заявка ждёт решения: человек, момент подачи и статус; чтения — заявка по участнику и профиль подавшего', async () => {
    const kit = world().kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      applicant: ProfilePerson.of(
        profileOf(APPLICANT, { name: APPLICANT_NAME, nick: APPLICANT_NICK }),
      ),
      requestedAt: REQUESTED_AT,
      status: 'pending',
      directClosed: false,
    });
    expect(
      callsOf(kit, 'getGroupJoinRequest').map((call) => call.input),
    ).toEqual([{ participantId: PARTICIPANT }]);
    expect(callsOf(kit, 'getUsersByIds').map((call) => call.input)).toEqual([
      { userIds: [APPLICANT] },
    ]);
  });

  test('профиля нет (пустой ответ) — данные без человека, «Профиля» нет, экран открыт', async () => {
    const kit = new GroupWorld().withRequest().kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      requestedAt: REQUESTED_AT,
      status: 'pending',
      directClosed: false,
    });
    expect(actionNames(screen)).not.toContain('profile');
  });

  test('отказ getUsersByIds — человека нет, экран открыт', async () => {
    const kit = world().kit();
    kit.ucs.answer(
      GetUsersByIdsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      requestedAt: REQUESTED_AT,
      status: 'pending',
      directClosed: false,
    });
  });

  test.each([
    ['принята', 'approved', APPROVED_LABEL],
    ['отклонена', 'declined', DECLINED_LABEL],
  ] as const)(
    'заявка %s: статус и строка итога `decisionLabel` по статусу',
    async (_, status, decisionLabel) => {
      const screen = await open(world(status).kit());

      expect(screen.view().data).toMatchObject({ status, decisionLabel });
    },
  );
});

describe('экран заявки — закрытый личный чат подавшего', () => {
  test.each([
    ['закрыт (blocked)', 'blocked', true],
    ['открыт (open)', 'open', false],
  ] as const)(
    'личный чат %s — directClosed %s',
    async (_, directChannel, directClosed) => {
      const kit = new GroupWorld()
        .withRequest()
        .withPerson(APPLICANT, APPLICANT_NAME, APPLICANT_NICK, directChannel)
        .kit();

      const screen = await open(kit);

      expect(screen.view().data).toMatchObject({ directClosed });
    },
  );

  test('в профиле нет признака личного чата — считается открытым', async () => {
    const screen = await open(world().kit());

    expect(screen.view().data).toMatchObject({ directClosed: false });
  });
});

describe('экран заявки — какие действия видны', () => {
  test('заявка ждёт решения: «Принять» и «Отклонить» доступны, больше действий нет', async () => {
    const screen = await open(world().kit());

    expect(actionNames(screen)).toEqual(['approve', 'decline', 'profile']);
    for (const name of ['approve', 'decline']) {
      expect(actionOf(screen, name)?.availability).toEqual({
        kind: 'available',
      });
    }
  });

  test('заявка решена: действий решения нет — остаётся строка итога и «Профиль»', async () => {
    const screen = await open(world('approved').kit());

    expect(actionNames(screen)).toEqual(['profile']);
  });
});

describe('экран заявки — «Профиль»', () => {
  test('«Профиль» ведёт на профиль подавшего (его uuid, а не участника группы)', async () => {
    const screen = await open(world().kit());

    const outcome = await screen.act({ action: 'profile', revision: 1, trace });

    expect(outcome).toEqual(movedTo('profile', { userId: APPLICANT }));
  });
});

describe('экран заявки — «Принять»', () => {
  test('без подтверждения: approveJoinRequest с участником; экран остаётся и перечитывается — итог «принята», действий нет', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    const outcome = await screen.act({ action: 'approve', revision: 1, trace });

    expect(
      callsOf(kit, 'approveJoinRequest').map((call) => call.input),
    ).toEqual([{ participantId: PARTICIPANT }]);
    expect(callsOf(kit, 'declineJoinRequest')).toEqual([]);
    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'getGroupJoinRequest')).toHaveLength(2);
    expect(screen.view().data).toMatchObject({
      status: 'approved',
      decisionLabel: APPROVED_LABEL,
    });
    expect(actionNames(screen)).toEqual(['profile']);
  });

  test('REQUEST_NOT_PENDING перехвачен (другой организатор отклонил раньше): тот же адрес перечитан, показан итог чужого решения, а не отказ', async () => {
    const group = world();
    const kit = group.kit();
    const screen = await open(kit);
    group.settle('declined');

    const outcome = await screen.act({ action: 'approve', revision: 1, trace });

    expect(callsOf(kit, 'approveJoinRequest')).toHaveLength(1);
    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(screen.view().data).toMatchObject({
      status: 'declined',
      decisionLabel: DECLINED_LABEL,
    });
    expect(actionNames(screen)).toEqual(['profile']);
  });

  test('отказ политики (ACCESS_DENIED) не перехвачен — вид отказа беседы, переход не выполнен', async () => {
    const kit = world().kit();
    kit.ucs.answer(
      ApproveJoinRequestUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({
          rule: 'canDecide',
          denyMessage: 'Решают организаторы школы',
        }),
      ),
    );
    const screen = await open(kit);

    const outcome = await screen.act({ action: 'approve', revision: 1, trace });

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'ACCESS_DENIED', caught: false },
    });
  });
});

describe('экран заявки — «Отклонить»', () => {
  test('отдельного подтверждения нет: без ввода UC не вызван, но и «Да» не спрашивают', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    const asked = await screen.act({ action: 'decline', revision: 1, trace });

    expect(asked).not.toMatchObject({ kind: 'confirm' });
    expect(callsOf(kit, 'declineJoinRequest')).toEqual([]);
  });

  test('со словом: declineJoinRequest с участником и note; экран остаётся и перечитывается — итог «отклонена», действий нет', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'decline',
      input: { note: 'Набор в январе' },
      revision: 1,
      trace,
    });

    expect(
      callsOf(kit, 'declineJoinRequest').map((call) => call.input),
    ).toEqual([{ participantId: PARTICIPANT, note: 'Набор в январе' }]);
    expect(callsOf(kit, 'approveJoinRequest')).toEqual([]);
    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(screen.view().data).toMatchObject({
      status: 'declined',
      decisionLabel: DECLINED_LABEL,
    });
    expect(actionNames(screen)).toEqual(['profile']);
  });

  test('без слова («След.» на шаге поля): declineJoinRequest без note', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    await screen.act({ action: 'decline', input: {}, revision: 1, trace });

    expect(
      callsOf(kit, 'declineJoinRequest').map((call) => call.input),
    ).toEqual([{ participantId: PARTICIPANT }]);
  });
});
