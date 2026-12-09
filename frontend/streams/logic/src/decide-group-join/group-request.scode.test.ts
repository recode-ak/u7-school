import { describe, expect, test } from 'bun:test';
import {
  ApproveJoinRequestUcDef,
  GetGroupJoinRequestUcDef,
  GroupParticipantErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ProfilePerson } from '@u7-scl/fe-app';
import { GroupRequestScreenDef } from '@u7-scl/ui';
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
import { COMMUNITY_URL } from '../streams-test-set.test-kit';
import { movedTo, refuse, subjectContext } from '../streams-world.test-kit';

// Экран заявки в группу студентов: данные — заявка из
// `getGroupJoinRequest`, имя и ник подавшего — из `getUsersByIds`; решена —
// строка итога `decisionLabel`, действий нет. «Принять» — `approveJoinRequest`
// без подтверждения, «Отклонить» — `declineJoinRequest` за подтверждением; оба
// оставляют на том же адресе и перечитывают. Право решать и состояние заявки
// проверяет домен (его тесты): экран ловит его отказы `REQUEST_NOT_PENDING` и
// `NOT_FOUND` и перечитывает, но сам не пересчитывает ни право, ни основания
// (TST-08). Тексты вида — `group-request.view.test.ts`.

const trace = requestTrace('r-act');

const APPROVED_LABEL = '✅ Заявка принята: человек в группе студентов.';
const DECLINED_LABEL = '❌ Заявка отклонена: в группу человек не войдёт.';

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

/** Имена действий без «Профиля»: его видимость — отдельные тесты ниже. */
const actionNames = (screen: Opened) =>
  screen
    .view()
    .actions.flatMap((action) =>
      action.name === 'profile' ? [] : [action.name],
    );

const actionOf = (screen: Opened, name: string) =>
  screen.view().actions.find((action) => action.name === name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

describe('экран заявки — данные', () => {
  test('заявка ждёт решения: человек с адресом сообщества, момент подачи и статус; чтения — заявка по участнику и профиль подавшего', async () => {
    const kit = world().kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      applicant: {
        person: ProfilePerson.of(
          profileOf(APPLICANT, { name: APPLICANT_NAME, nick: APPLICANT_NICK }),
        ),
        communityUrl: COMMUNITY_URL,
      },
      requestedAt: REQUESTED_AT,
      status: 'pending',
    });
    expect(
      callsOf(kit, 'getGroupJoinRequest').map((call) => call.input),
    ).toEqual([{ participantId: PARTICIPANT }]);
    expect(callsOf(kit, 'getUsersByIds').map((call) => call.input)).toEqual([
      { userIds: [APPLICANT] },
    ]);
  });

  test('профиля нет (пустой ответ) — данные без человека, экран открыт', async () => {
    const kit = new GroupWorld().withRequest().kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      requestedAt: REQUESTED_AT,
      status: 'pending',
    });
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
    });
  });

  test('заявка ждёт решения — строки итога в данных нет', async () => {
    const screen = await open(world().kit());

    expect('decisionLabel' in (screen.view().data as object)).toBe(false);
  });

  test.each([
    ['принята', 'approved', APPROVED_LABEL],
    ['отклонена', 'declined', DECLINED_LABEL],
  ] as const)(
    'заявка %s: статус и строка итога `decisionLabel` дословно из ux',
    async (_, status, decisionLabel) => {
      const screen = await open(world(status).kit());

      expect(screen.view().data).toMatchObject({ status, decisionLabel });
    },
  );

  test('заявки с таким адресом нет — экран закрыт отказом с кодом «участник группы не найден»', async () => {
    const screen = await open(
      world().kit(),
      '00000000-0000-4000-8000-0000000f0999',
    );

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: GroupParticipantErrors.NOT_FOUND.code },
    });
  });

  test('отказ домена на чтении заявки (нет права решать) закрывает экран его же кодом', async () => {
    const kit = world().kit();
    kit.ucs.answer(
      GetGroupJoinRequestUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({
          rule: 'canDecide',
          denyMessage: 'Решают организаторы школы',
        }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'ACCESS_DENIED' },
    });
  });
});

describe('экран заявки — какие действия видны', () => {
  test('заявка ждёт решения: «Принять» и «Отклонить» доступны, больше действий нет', async () => {
    const screen = await open(world().kit());

    expect(actionNames(screen)).toEqual(['approve', 'decline']);
    for (const name of ['approve', 'decline']) {
      expect(actionOf(screen, name)?.availability).toEqual({
        kind: 'available',
      });
    }
    expect(GroupRequestScreenDef.actions.approve.label).toBe('✅ Принять');
    expect(GroupRequestScreenDef.actions.decline.label).toBe('❌ Отклонить');
  });

  test.each([
    ['принята', 'approved'],
    ['отклонена', 'declined'],
  ] as const)(
    'заявка %s: действий нет — остаётся строка итога',
    async (_, status) => {
      const screen = await open(world(status).kit());

      expect(actionNames(screen)).toEqual([]);
    },
  );
});

describe('экран заявки — «Профиль»', () => {
  test.each([
    ['ждёт', 'pending'],
    ['принята', 'approved'],
    ['отклонена', 'declined'],
  ] as const)(
    'заявка %s, профиль подавшего прочитан: «Профиль» доступен',
    async (_, status) => {
      const screen = await open(world(status).kit());

      expect(actionOf(screen, 'profile')?.availability).toEqual({
        kind: 'available',
      });
    },
  );

  test('профиль подавшего не прочитан (пустой ответ): «Профиль» скрыт', async () => {
    const screen = await open(new GroupWorld().withRequest().kit());

    expect(actionOf(screen, 'profile')).toBeUndefined();
  });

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
    expect(actionNames(screen)).toEqual([]);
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
    expect(actionNames(screen)).toEqual([]);
  });

  test('NOT_FOUND перехвачен (участник исчез): экран остаётся и перечитывается — закрыт отказом «участник не найден»', async () => {
    const group = world();
    const kit = group.kit();
    const screen = await open(kit);
    group.vanish();

    const outcome = await screen.act({ action: 'approve', revision: 1, trace });

    expect(outcome).toMatchObject({ kind: 'stayed' });
    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: GroupParticipantErrors.NOT_FOUND.code },
    });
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
  test('сначала подтверждение с текстами ux, UC не вызван', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    const asked = await screen.act({ action: 'decline', revision: 1, trace });

    expect(asked).toEqual({
      kind: 'confirm',
      label: 'Отклонить заявку?',
      description:
        'Человек не попадёт в группу студентов, и бот ему ничего не напишет.',
    });
    expect(callsOf(kit, 'declineJoinRequest')).toEqual([]);
  });

  test('с подтверждением: declineJoinRequest с участником; экран остаётся и перечитывается — итог «отклонена», действий нет', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'decline',
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(
      callsOf(kit, 'declineJoinRequest').map((call) => call.input),
    ).toEqual([{ participantId: PARTICIPANT }]);
    expect(callsOf(kit, 'approveJoinRequest')).toEqual([]);
    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(screen.view().data).toMatchObject({
      status: 'declined',
      decisionLabel: DECLINED_LABEL,
    });
    expect(actionNames(screen)).toEqual([]);
  });

  test('REQUEST_NOT_PENDING перехвачен (другой организатор принял раньше): перечитан итог «принята»', async () => {
    const group = world();
    const kit = group.kit();
    const screen = await open(kit);
    group.settle('approved');

    const outcome = await screen.act({
      action: 'decline',
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(screen.view().data).toMatchObject({
      status: 'approved',
      decisionLabel: APPROVED_LABEL,
    });
  });
});
