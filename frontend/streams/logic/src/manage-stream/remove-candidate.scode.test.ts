import { describe, expect, test } from 'bun:test';
import { StudentErrors } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { RemoveCandidateScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  CANDIDATE_NAME,
  CANDIDATE_RECORD,
  MENTOR,
  movedTo,
  refuse,
  StreamsWorld,
  streamId,
  streamOf,
  subjectContext,
} from '../streams-world.test-kit';

// Код экрана кандидата на снятие: название потока и права — из ответа
// `getStream`, дни и «учится ли» — из `getStudentInactivity`, имя — из
// `getUsersByIds` (D-72, DOM-18). «Снять с учёбы» — команда `markAbandoned` с
// причиной `inactivity` за подтверждением; прячется без прав управления,
// отключается, когда студент уже не учится. Транзит рантайма (переход, отказ,
// подтверждение) проверен в `stream-card.scode.test.ts`.

const trace = requestTrace('r-act');
const STREAM = streamId(1);

/** Мир с потоком ментора и кандидатом на снятие. */
const world = (canManage = true) =>
  new StreamsWorld()
    .withStream(streamOf(1, { canManage }))
    .withCandidate({ days: 7 });

const open = (kit: RuntimeKit) =>
  kit.runtime.open(
    RemoveCandidateScreenDef.at({
      streamId: STREAM,
      studentId: CANDIDATE_RECORD,
    }),
    RuntimeKit.options(subjectContext(MENTOR)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const actionOf = (screen: Opened, name: string) =>
  screen.view().actions.find((action) => action.name === name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

describe('экран кандидата — данные', () => {
  test('ментор: название потока, имя студента, свежие дни, «учится», права — из ответов чтений', async () => {
    const kit = world().withCandidate({ days: 9 }).kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      streamTitle: 'Поток 1',
      studentName: CANDIDATE_NAME,
      days: 9,
      inProgress: true,
      canManage: true,
    });
    expect(
      callsOf(kit, 'getStudentInactivity').map((call) => call.input),
    ).toEqual([{ streamId: STREAM, studentId: CANDIDATE_RECORD }]);
  });

  test('профиля студента нет — имени в данных нет, экран открыт', async () => {
    const kit = world().withCandidate({ named: false }).kit();

    const screen = await open(kit);

    expect('studentName' in (screen.view().data as object)).toBe(false);
    expect(screen.view().data).toMatchObject({
      days: 7,
      streamTitle: 'Поток 1',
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

    expect('studentName' in (screen.view().data as object)).toBe(false);
  });

  test('записи студента нет в потоке (NOT_FOUND) — экран закрыт отказом с кодом студента', async () => {
    const kit = new StreamsWorld().withStream(streamOf(1)).kit();

    const screen = await open(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: StudentErrors.NOT_FOUND.code },
    });
  });
});

describe('экран кандидата — «Снять с учёбы»', () => {
  test('ментор: действие доступно, «К потоку» — всегда', async () => {
    const screen = await open(world().kit());

    expect(actionNames(screen)).toEqual(['markAbandoned', 'toStream']);
    expect(actionOf(screen, 'markAbandoned')?.availability).toEqual({
      kind: 'available',
    });
  });

  test('canManage = false: «Снять с учёбы» скрыто, «К потоку» остаётся', async () => {
    const screen = await open(world(false).kit());

    expect(actionNames(screen)).toEqual(['toStream']);
  });

  test('студент уже не учится: «Снять с учёбы» отключено с причиной из ошибки правила', async () => {
    const screen = await open(
      world().withCandidate({ inProgress: false }).kit(),
    );

    expect(actionOf(screen, 'markAbandoned')?.availability).toEqual({
      kind: 'disabled',
      text: StudentErrors.NOT_STUDYING.label,
    });
    expect(actionNames(screen)).toContain('toStream');
  });

  test('сначала подтверждение с текстами старого экрана, UC не вызван', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    const asked = await screen.act({
      action: 'markAbandoned',
      revision: 1,
      trace,
    });

    expect(asked).toEqual({
      kind: 'confirm',
      label: 'Снять студента с учёбы за бездействие?',
      description:
        'Студент будет исключён из группы студентов и получит уведомление.',
    });
    expect(callsOf(kit, 'markAbandoned')).toEqual([]);
  });

  test('с подтверждением — markAbandoned с потоком, записью и причиной inactivity, переход на карточку потока', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    const done = await screen.act({
      action: 'markAbandoned',
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(callsOf(kit, 'markAbandoned').map((call) => call.input)).toEqual([
      { streamId: STREAM, studentId: CANDIDATE_RECORD, cause: 'inactivity' },
    ]);
    expect(done).toEqual(movedTo('streamCard', { streamId: STREAM }));
  });

  test('NOT_STUDYING перехвачен: тот же адрес перечитан, действие отключено', async () => {
    const kit = world()
      .withAbandonRefusal(StudentErrors.NOT_STUDYING.make())
      .kit();
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'markAbandoned',
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'getStudentInactivity')).toHaveLength(2);
    expect(actionOf(screen, 'markAbandoned')?.availability).toEqual({
      kind: 'disabled',
      text: StudentErrors.NOT_STUDYING.label,
    });
  });

  test('отказ политики (ACCESS_DENIED) не перехвачен — вид отказа беседы, перехода нет', async () => {
    const kit = world()
      .withAbandonRefusal(
        CoreErrors.ACCESS_DENIED.make({
          rule: 'canMarkAbandoned',
          denyMessage: 'Только ментор потока',
        }),
      )
      .kit();
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'markAbandoned',
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'ACCESS_DENIED', caught: false },
    });
  });
});

describe('экран кандидата — «К потоку»', () => {
  test('переход на карточку этого потока без вызова команд', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'toStream',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamCard', { streamId: STREAM }));
    expect(callsOf(kit, 'markAbandoned')).toEqual([]);
  });
});
