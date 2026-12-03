import { describe, expect, test } from 'bun:test';
import { StreamEnrolledScreenDef, StreamEnrollScreenDef } from '@u7-scl/ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import { EnrollWorld } from '../streams-enroll-world.test-kit';
import {
  movedTo,
  START,
  StreamsWorld,
  streamId,
  streamOf,
  subjectContext,
  VIEWER,
} from '../streams-world.test-kit';

// Код экрана «Вы записаны»: адрес открывается по ссылке, из снимка беседы и
// руками у любого, а `getStream` отдаёт ссылку на группу каждому читателю
// (`allowAll`). Поэтому название, дата и ссылка — только когда живая запись
// человека принадлежит этому потоку (П-7); иначе данных нет вовсе.

const trace = requestTrace('r-act');
const STREAM = streamId(1);
const GROUP = 'https://t.me/+groupInviteLink77';

const open = (kit: RuntimeKit, id = STREAM, subject = VIEWER) =>
  kit.runtime.open(
    StreamEnrolledScreenDef.at({ streamId: id }),
    RuntimeKit.options(subjectContext(subject)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

/** Поток 1 с группой; запись зрителя — по `withActive`. */
const world = () =>
  new StreamsWorld().withStream(streamOf(1, { telegramGroupInvite: GROUP }));

describe('«Вы записаны» — данные', () => {
  test('живая запись этого потока — название, начало и ссылка на группу', async () => {
    const kit = world().withActive(VIEWER, STREAM).kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      enrolled: { title: 'Поток 1', startDate: START, groupInvite: GROUP },
    });
  });

  test('группы у потока нет — ссылки в данных нет', async () => {
    const kit = new StreamsWorld()
      .withStream(streamOf(1))
      .withActive(VIEWER, STREAM)
      .kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      enrolled: { title: 'Поток 1', startDate: START },
    });
  });

  test('записи нет (адрес открыт по ссылке посторонним) — данных нет, ссылка на группу не раскрыта', async () => {
    const screen = await open(world().kit());

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toStrictEqual({});
    expect(JSON.stringify(screen.view())).not.toContain(GROUP);
    expect(JSON.stringify(screen.view())).not.toContain('Поток 1');
  });

  test('живая запись в другом потоке — данных этого потока нет, ссылка не раскрыта', async () => {
    const kit = world()
      .withStream(streamOf(2, { telegramGroupInvite: 'https://t.me/+other' }))
      .withActive(VIEWER, streamId(2))
      .kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({});
    expect(JSON.stringify(screen.view())).not.toContain(GROUP);
    expect(JSON.stringify(screen.view())).not.toContain('https://t.me/+other');
  });

  test('чужая запись (другой человек) не показывается зрителю: читается запись самого зрителя', async () => {
    const kit = world()
      .withActive('00000000-0000-4000-8000-0000000a0099', STREAM)
      .kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({});
    expect(
      kit.ucs.calls
        .filter((call) => call.uc === 'getActiveStudent')
        .map((call) => call.input),
    ).toEqual([{ userId: VIEWER }]);
  });
});

describe('«Вы записаны» — после записи', () => {
  test('записался на экране записи, перешёл по исходу — экран показывает его только что созданную запись', async () => {
    const kit = new EnrollWorld()
      .withStream(streamOf(1, { telegramGroupInvite: GROUP }))
      .kit();
    const enroll = await kit.runtime.open(
      StreamEnrollScreenDef.at({ streamId: STREAM }),
      RuntimeKit.options(subjectContext(VIEWER)),
    );

    const moved = await enroll.act({ action: 'join', revision: 1, trace });
    const screen = await open(kit);

    expect(moved).toEqual(movedTo('streamEnrolled', { streamId: STREAM }));
    expect(screen.view().data).toStrictEqual({
      enrolled: { title: 'Поток 1', startDate: START, groupInvite: GROUP },
    });
  });
});

describe('«Вы записаны» — действия', () => {
  test('«К потоку» и «Главное меню» есть и со своей записью, и без неё', async () => {
    const own = await open(world().withActive(VIEWER, STREAM).kit());
    const none = await open(world().kit());

    expect(actionNames(own)).toEqual(['toStream', 'mainMenu']);
    expect(actionNames(none)).toEqual(['toStream', 'mainMenu']);
  });

  test('«К потоку» — переход на карточку этого потока', async () => {
    const screen = await open(world().withActive(VIEWER, STREAM).kit());

    const outcome = await screen.act({
      action: 'toStream',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamCard', { streamId: STREAM }));
  });

  test('«Главное меню» — выход без данных', async () => {
    const screen = await open(world().withActive(VIEWER, STREAM).kit());

    const outcome = await screen.act({
      action: 'mainMenu',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'exited', exit: 'mainMenu' });
  });
});
