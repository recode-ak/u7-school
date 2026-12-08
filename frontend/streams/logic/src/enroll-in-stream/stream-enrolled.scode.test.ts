import { describe, expect, test } from 'bun:test';
import { GetStudentInStreamUcDef } from '@u7-scl/domain/stream/contract';
import { StreamEnrolledScreenDef, StreamEnrollScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import { EnrollWorld } from '../streams-enroll-world.test-kit';
import {
  movedTo,
  refuse,
  START,
  StreamsWorld,
  streamId,
  streamOf,
  subjectContext,
  VIEWER,
} from '../streams-world.test-kit';

// Код экрана «Вы записаны»: адрес открывается по ссылке, из снимка беседы и
// руками у любого. Запись человека в этом потоке читает `getStudentInStream`
// (не `getActiveStudent`). Запись `inProgress` — название, дата и ссылка школы
// в группу студентов (`getGroupInvite`: её отдают только при основании); состояние
// записи (`enrolled` или `active`) задаёт заголовок и строку даты, а не часы.
// Заявка (`requested`) — только название потока: без даты, группы и «Моей
// учёбы». Прочее (записи нет, чужая, отклонённая, ушедшая, завершённая) —
// данных нет вовсе. Ссылку отдаёт `getGroupInvite` — экран основание не
// пересчитывает: пришла ссылка — она в данных.

const trace = requestTrace('r-act');
const STREAM = streamId(1);
const INVITE = 'https://t.me/+schoolStudentsInvite';

const open = (kit: RuntimeKit, id = STREAM, subject = VIEWER) =>
  kit.runtime.open(
    StreamEnrolledScreenDef.at({ streamId: id }),
    RuntimeKit.options(subjectContext(subject)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

/** Поток 1 и ссылка школы в группу; запись зрителя — по `withRecord`. */
const world = () =>
  new StreamsWorld().withStream(streamOf(1)).withGroupInvite(INVITE);

describe('«Вы записаны» — данные', () => {
  test('запись enrolled этого потока и ссылка школы пришла — состояние, название, начало и groupInviteUrl; читается запись потока, а не живая', async () => {
    const kit = world().withRecord(STREAM, 'enrolled').kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      enrolled: {
        state: 'enrolled',
        title: 'Поток 1',
        startDate: START,
        groupInviteUrl: INVITE,
      },
    });
    expect(callsOf(kit, 'getGroupInvite').map((call) => call.input)).toEqual([
      {},
    ]);
    expect(
      callsOf(kit, 'getStudentInStream').map((call) => call.input),
    ).toEqual([{ streamId: STREAM }]);
    expect(callsOf(kit, 'getActiveStudent')).toEqual([]);
  });

  test('запись active (принят в идущий поток) — состояние active, дата старта потока в прошлом остаётся в данных, ссылка школы пришла', async () => {
    const kit = world().withRecord(STREAM, 'active').kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      enrolled: {
        state: 'active',
        title: 'Поток 1',
        startDate: START,
        groupInviteUrl: INVITE,
      },
    });
  });

  test('ссылка не пришла (основания нет или школа её не задала) — groupInviteUrl в данных нет', async () => {
    const kit = new StreamsWorld()
      .withStream(streamOf(1))
      .withRecord(STREAM, 'enrolled')
      .kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      enrolled: { state: 'enrolled', title: 'Поток 1', startDate: START },
    });
  });

  test('заявка requested — только название и состояние: без даты старта, места и группы; ссылка школы не читается и не раскрыта', async () => {
    const kit = world().withRecord(STREAM, 'requested').kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      enrolled: { state: 'requested', title: 'Поток 1' },
    });
    expect(callsOf(kit, 'getGroupInvite')).toEqual([]);
    expect(JSON.stringify(screen.view())).not.toContain(INVITE);
  });

  test('записи нет (адрес открыт по ссылке посторонним) — данных нет, ссылка школы не раскрыта даже при ответе getGroupInvite', async () => {
    const screen = await open(world().kit());

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toStrictEqual({});
    expect(JSON.stringify(screen.view())).not.toContain(INVITE);
    expect(JSON.stringify(screen.view())).not.toContain('Поток 1');
  });

  test.each(['abandoned', 'advanced', 'not_advanced', 'unfinished'] as const)(
    'запись %s (ушёл или завершил) — данных нет, ссылка школы не раскрыта',
    async (status) => {
      const screen = await open(world().withRecord(STREAM, status).kit());

      expect(screen.view().data).toStrictEqual({});
      expect(JSON.stringify(screen.view())).not.toContain(INVITE);
    },
  );

  test('отклонённая заявка — данных нет: причину человек видит в уведомлении и на экране записи', async () => {
    const screen = await open(
      world().withDeclinedRecord(STREAM, 'Нет мест').kit(),
    );

    expect(screen.view().data).toStrictEqual({});
    expect(JSON.stringify(screen.view())).not.toContain('Нет мест');
  });

  test('запись в другом потоке — данных этого потока нет, ссылка школы не раскрыта', async () => {
    const kit = world()
      .withStream(streamOf(2))
      .withRecord(streamId(2), 'active')
      .kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({});
    expect(JSON.stringify(screen.view())).not.toContain(INVITE);
    expect(
      callsOf(kit, 'getStudentInStream').map((call) => call.input),
    ).toEqual([{ streamId: STREAM }]);
  });

  test('чужая запись (другой человек) не показывается зрителю: читается запись самого зрителя', async () => {
    const kit = world()
      .withActive('00000000-0000-4000-8000-0000000a0099', STREAM)
      .kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({});
  });

  test('отказ чтения своей записи — данных нет, экран открыт', async () => {
    const kit = world().withRecord(STREAM, 'active').kit();
    kit.ucs.answer(
      GetStudentInStreamUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toStrictEqual({});
  });
});

describe('«Вы записаны» — после записи', () => {
  test('записался в наборе на экране записи, перешёл по исходу — экран показывает его только что созданную запись и ссылку школы', async () => {
    const kit = new EnrollWorld()
      .withStream(streamOf(1))
      .withGroupInvite(INVITE)
      .kit();
    const enroll = await kit.runtime.open(
      StreamEnrollScreenDef.at({ streamId: STREAM }),
      RuntimeKit.options(subjectContext(VIEWER)),
    );

    const moved = await enroll.act({ action: 'join', revision: 1, trace });
    const screen = await open(kit);

    expect(moved).toEqual(movedTo('streamEnrolled', { streamId: STREAM }));
    expect(screen.view().data).toMatchObject({
      enrolled: { title: 'Поток 1', startDate: START, groupInviteUrl: INVITE },
    });
  });

  test('подал заявку в идущий поток, перешёл по исходу — «Заявка отправлена» без даты и группы', async () => {
    const kit = new EnrollWorld()
      .withStream(streamOf(1, { status: 'active', isEnrolling: false }))
      .withGroupInvite(INVITE)
      .kit();
    const enroll = await kit.runtime.open(
      StreamEnrollScreenDef.at({ streamId: STREAM }),
      RuntimeKit.options(subjectContext(VIEWER)),
    );

    const moved = await enroll.act({ action: 'join', revision: 1, trace });
    const screen = await open(kit);

    expect(moved).toEqual(movedTo('streamEnrolled', { streamId: STREAM }));
    expect(screen.view().data).toStrictEqual({
      enrolled: { state: 'requested', title: 'Поток 1' },
    });
  });
});

describe('«Вы записаны» — действия', () => {
  test('своя запись: «🎓 Моя учёба», «К потоку», «Главное меню» — в этом порядке', async () => {
    const own = await open(world().withRecord(STREAM, 'enrolled').kit());

    expect(actionNames(own)).toEqual(['toStudy', 'toStream', 'mainMenu']);
  });

  test('запись active: «🎓 Моя учёба», «К потоку», «Главное меню»', async () => {
    const own = await open(world().withRecord(STREAM, 'active').kit());

    expect(actionNames(own)).toEqual(['toStudy', 'toStream', 'mainMenu']);
  });

  test('заявка: «🎓 Моя учёба» скрыта, «К потоку» и «Главное меню» остаются', async () => {
    const own = await open(world().withRecord(STREAM, 'requested').kit());

    expect(actionNames(own)).toEqual(['toStream', 'mainMenu']);
  });

  test('записи нет (адрес открыт посторонним): «🎓 Моя учёба» скрыта, «К потоку» и «Главное меню» остаются', async () => {
    const none = await open(world().kit());

    expect(actionNames(none)).toEqual(['toStream', 'mainMenu']);
  });

  test('«🎓 Моя учёба» — выход `study`: учёбу открывает кнопка меню, а не переход этой сторис', async () => {
    const screen = await open(world().withRecord(STREAM, 'enrolled').kit());

    const outcome = await screen.act({
      action: 'toStudy',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'exited', exit: 'study' });
  });

  test('«К потоку» — переход на карточку этого потока', async () => {
    const screen = await open(world().withRecord(STREAM, 'enrolled').kit());

    const outcome = await screen.act({
      action: 'toStream',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamCard', { streamId: STREAM }));
  });

  test('«Главное меню» — выход без данных', async () => {
    const screen = await open(world().withRecord(STREAM, 'enrolled').kit());

    const outcome = await screen.act({
      action: 'mainMenu',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'exited', exit: 'mainMenu' });
  });
});
