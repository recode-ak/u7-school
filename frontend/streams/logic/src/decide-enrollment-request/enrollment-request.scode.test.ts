import { describe, expect, test } from 'bun:test';
import { StudentErrors } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { EnrollmentRequestScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  MENTOR,
  movedTo,
  refuse,
  StreamsWorld,
  streamId,
  streamOf,
  subjectContext,
  VIEWER,
} from '../streams-world.test-kit';

// Экран заявки в идущий поток для ментора: заявка — в списке
// `listEnrollmentRequests` (есть — ждёт, нет — решена или чужая), имя подавшего
// — `getUsersByIds`, название потока — `getStream`. Не-ментор получает отказ
// чтения домена — экран закрыт. Решённая заявка: строка «Заявка уже
// рассмотрена», действий нет. «Принять» — за подтверждением, «Отклонить» — форма
// с причиной (поле `reason` из домена: пустая отклоняется схемой, пределы 1…500);
// после решения — назад на «Студенты потока». Гонка двух решающих
// (`REQUEST_NOT_PENDING`, `NOT_FOUND`) перехвачена — экран перечитан. Отказы
// правил одобрения (`ALREADY_STUDYING`, `ENROLLMENT_CLOSED`, `NO_STEPS`) не
// перехвачены: человек видит текст правила; проверяем код ошибки, а не текст.
// Правила и право решать — домен (его тесты).

const trace = requestTrace('r-act');
const STREAM = streamId(1);
const REQUEST = '00000000-0000-4000-8000-0000000e0777';
const APPLICANT = '00000000-0000-4000-8000-0000000a0777';
const NAME = 'Алия Студентова';
const REQUESTED_AT = Date.UTC(2026, 9, 5, 9, 35);

/** Идущий поток под управлением ментора и одна ждущая заявка с профилем подавшего. */
const world = () =>
  new StreamsWorld()
    .withStream(
      streamOf(1, { status: 'active', isEnrolling: false, canManage: true }),
    )
    .withRequests(STREAM, [
      {
        studentId: REQUEST,
        userId: APPLICANT,
        requestedAt: REQUESTED_AT,
        name: NAME,
      },
    ]);

const open = (kit: RuntimeKit, subject = MENTOR, studentId = REQUEST) =>
  kit.runtime.open(
    EnrollmentRequestScreenDef.at({ streamId: STREAM, studentId }),
    RuntimeKit.options(subjectContext(subject)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const actionOf = (screen: Opened, name: string) =>
  screen.view().actions.find((action) => action.name === name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

const decline = (screen: Opened, reason: string) =>
  screen.act({
    action: 'decline',
    input: { reason },
    confirmed: true,
    revision: 1,
    trace,
  });

describe('экран заявки — данные', () => {
  test('заявка ждёт решения: название потока, имя, момент подачи; чтения — заявки потока, профиль подавшего, поток', async () => {
    const kit = world().kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      streamTitle: 'Поток 1',
      studentName: NAME,
      requestedAt: REQUESTED_AT,
      pending: true,
    });
    expect(
      callsOf(kit, 'listEnrollmentRequests').map((call) => call.input),
    ).toEqual([{ streamId: STREAM }]);
    expect(callsOf(kit, 'getUsersByIds').map((call) => call.input)).toEqual([
      { userIds: [APPLICANT] },
    ]);
    expect(callsOf(kit, 'getStream').map((call) => call.input)).toEqual([
      { streamId: STREAM },
    ]);
  });

  test('профиля нет — данные без имени (вид напишет «Студент»), экран открыт', async () => {
    const kit = world()
      .withRequests(STREAM, [
        { studentId: REQUEST, userId: APPLICANT, requestedAt: REQUESTED_AT },
      ])
      .kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      streamTitle: 'Поток 1',
      requestedAt: REQUESTED_AT,
      pending: true,
    });
  });

  test('отказ getUsersByIds — имени нет, экран открыт', async () => {
    const kit = world().kit();
    kit.ucs.answer(
      GetUsersByIdsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toStrictEqual({
      streamTitle: 'Поток 1',
      requestedAt: REQUESTED_AT,
      pending: true,
    });
  });

  test('заявки нет в списке (решена или адрес чужой) — «Заявка уже рассмотрена», имя и момент подачи не раскрыты', async () => {
    const kit = world().kit();

    const screen = await open(
      kit,
      MENTOR,
      '00000000-0000-4000-8000-0000000e0999',
    );

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toStrictEqual({
      streamTitle: 'Поток 1',
      pending: false,
      decisionLabel: StudentErrors.REQUEST_NOT_PENDING.label,
    });
    expect(JSON.stringify(screen.view())).not.toContain(NAME);
  });

  test('не-ментор: отказ чтения заявок домена закрывает экран его же кодом, данных нет', async () => {
    const kit = new StreamsWorld()
      .withStream(streamOf(1, { status: 'active', isEnrolling: false }))
      .withRequests(STREAM, [
        {
          studentId: REQUEST,
          userId: APPLICANT,
          requestedAt: REQUESTED_AT,
          name: NAME,
        },
      ])
      .kit();

    const screen = await open(kit, VIEWER);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'ACCESS_DENIED' },
    });
    expect(JSON.stringify(screen.view())).not.toContain(NAME);
  });

  test('потока нет — экран закрыт отказом с кодом потока', async () => {
    const screen = await open(new StreamsWorld().kit());

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STREAM_NOT_FOUND' },
    });
  });
});

describe('экран заявки — действия', () => {
  test('заявка ждёт: «✅ Принять» и «❌ Отклонить» доступны', async () => {
    const screen = await open(world().kit());

    expect(actionNames(screen)).toEqual(
      expect.arrayContaining(['approve', 'decline']),
    );
    for (const name of ['approve', 'decline']) {
      expect(actionOf(screen, name)?.availability).toEqual({
        kind: 'available',
      });
    }
    expect(EnrollmentRequestScreenDef.actions.approve.label).toBe('✅ Принять');
    expect(EnrollmentRequestScreenDef.actions.decline.label).toBe(
      '❌ Отклонить',
    );
  });

  test('заявка решена или чужая — действий решения нет', async () => {
    const screen = await open(
      world().kit(),
      MENTOR,
      '00000000-0000-4000-8000-0000000e0999',
    );

    expect(actionNames(screen)).not.toContain('approve');
    expect(actionNames(screen)).not.toContain('decline');
  });

  test('«Отклонить» — форма с одним полем `reason`: подпись и подсказка из домена', async () => {
    const screen = await open(world().kit());

    expect(actionOf(screen, 'decline')?.fields).toMatchObject([
      {
        name: 'reason',
        label: 'Причина отказа',
        hint: 'Её увидит человек, подавший заявку',
        kind: 'string',
        optional: false,
      },
    ]);
  });
});

describe('экран заявки — «Принять»', () => {
  test('сначала подтверждение («Студент получит сообщение»), UC не вызван', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    const asked = await screen.act({ action: 'approve', revision: 1, trace });

    expect(asked).toMatchObject({ kind: 'confirm' });
    if (asked.kind !== 'confirm') throw new Error(asked.kind);
    expect(JSON.stringify(asked)).toContain('Студент получит сообщение');
    expect(callsOf(kit, 'approveEnrollmentRequest')).toEqual([]);
  });

  test('с подтверждением: approveEnrollmentRequest с потоком и записью-заявкой; переход назад на «Студенты потока»', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'approve',
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(
      callsOf(kit, 'approveEnrollmentRequest').map((call) => call.input),
    ).toEqual([{ streamId: STREAM, studentId: REQUEST }]);
    expect(callsOf(kit, 'declineEnrollmentRequest')).toEqual([]);
    expect(outcome).toEqual(movedTo('streamStudents', { streamId: STREAM }));
  });

  test.each([
    ['REQUEST_NOT_PENDING (другой ментор решил раньше)', 'pending'],
    ['NOT_FOUND (запись исчезла)', 'notFound'],
  ] as const)(
    '%s — перехвачен: экран остаётся и перечитывается, а не отказ',
    async (_, kind) => {
      const kitWorld = world();
      const kit = kitWorld.kit();
      const screen = await open(kit);
      kitWorld.withRequests(STREAM, []);
      if (kind === 'notFound') {
        kitWorld.withDecideRefusal(StudentErrors.NOT_FOUND.make());
      }

      const outcome = await screen.act({
        action: 'approve',
        confirmed: true,
        revision: 1,
        trace,
      });

      expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
      expect(callsOf(kit, 'listEnrollmentRequests')).toHaveLength(2);
      expect(screen.view().data).toMatchObject({ pending: false });
      expect(actionNames(screen)).not.toContain('approve');
    },
  );

  test.each([
    ['STUDENT_ALREADY_STUDYING', StudentErrors.ALREADY_STUDYING.make()],
    ['STUDENT_ENROLLMENT_CLOSED', StudentErrors.ENROLLMENT_CLOSED.make()],
    ['STUDENT_NO_STEPS', StudentErrors.NO_STEPS.make()],
  ] as const)(
    'отказ правила %s не перехвачен: refused с кодом (не текстом), экран не перечитан',
    async (code, error) => {
      const kit = world().withDecideRefusal(error).kit();
      const screen = await open(kit);

      const outcome = await screen.act({
        action: 'approve',
        confirmed: true,
        revision: 1,
        trace,
      });

      expect(outcome).toMatchObject({
        kind: 'refused',
        refusal: { code, caught: false },
      });
      expect(callsOf(kit, 'listEnrollmentRequests')).toHaveLength(1);
    },
  );
});

describe('экран заявки — «Отклонить»', () => {
  test('причина из ввода: declineEnrollmentRequest с потоком, записью-заявкой и reason; переход назад на «Студенты потока»', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    const outcome = await decline(screen, 'Нет мест в группе');

    expect(
      callsOf(kit, 'declineEnrollmentRequest').map((call) => call.input),
    ).toEqual([
      { streamId: STREAM, studentId: REQUEST, reason: 'Нет мест в группе' },
    ]);
    expect(callsOf(kit, 'approveEnrollmentRequest')).toEqual([]);
    expect(outcome).toEqual(movedTo('streamStudents', { streamId: STREAM }));
  });

  test('причина ровно в предел (500) — принята', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    const outcome = await decline(screen, 'я'.repeat(500));

    expect(outcome).toMatchObject({ kind: 'moved' });
    expect(callsOf(kit, 'declineEnrollmentRequest')).toHaveLength(1);
  });

  test.each([
    ['пустая', ''],
    ['из пробелов', '   '],
    ['длиннее 500', 'я'.repeat(501)],
  ])(
    'причина %s — отказ схемы домена на поле reason, UC не вызван',
    async (_, reason) => {
      const kit = world().kit();
      const screen = await open(kit);

      const outcome = await decline(screen, reason);

      expect(outcome).toMatchObject({
        kind: 'rejected',
        issues: [{ field: 'reason' }],
      });
      expect(callsOf(kit, 'declineEnrollmentRequest')).toEqual([]);
    },
  );

  test.each([
    ['REQUEST_NOT_PENDING', 'pending'],
    ['NOT_FOUND', 'notFound'],
  ] as const)(
    '%s перехвачен: экран остаётся и перечитывается',
    async (_, kind) => {
      const kitWorld = world();
      const kit = kitWorld.kit();
      const screen = await open(kit);
      kitWorld.withRequests(STREAM, []);
      if (kind === 'notFound') {
        kitWorld.withDecideRefusal(StudentErrors.NOT_FOUND.make());
      }

      const outcome = await decline(screen, 'Нет мест');

      expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
      expect(screen.view().data).toMatchObject({ pending: false });
    },
  );

  test('отказ политики (ACCESS_DENIED) не перехвачен — refused, перехода нет', async () => {
    const kit = world()
      .withDecideRefusal(
        CoreErrors.ACCESS_DENIED.make({
          rule: 'canDecideRequest',
          denyMessage: 'Решает ментор потока',
        }),
      )
      .kit();
    const screen = await open(kit);

    const outcome = await decline(screen, 'Нет мест');

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'ACCESS_DENIED', caught: false },
    });
  });
});
