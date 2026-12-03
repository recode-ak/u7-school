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
// руками у любого. Поэтому название, дата и ссылка школы в группу студентов —
// только когда живая запись человека принадлежит этому потоку (П-7); иначе
// данных нет вовсе. Ссылку отдаёт `getGroupInvite` (В8, П-4) — только тому, у
// кого есть основание; экран основание не пересчитывает: пришла ссылка — она в
// данных. Ссылку потока (`telegramGroupInvite`) экран больше не читает.

const trace = requestTrace('r-act');
const STREAM = streamId(1);
const INVITE = 'https://t.me/+schoolStudentsInvite';
const STREAM_GROUP = 'https://t.me/+streamGroupInviteLink77';

const open = (kit: RuntimeKit, id = STREAM, subject = VIEWER) =>
  kit.runtime.open(
    StreamEnrolledScreenDef.at({ streamId: id }),
    RuntimeKit.options(subjectContext(subject)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

/** Поток 1 и ссылка школы в группу; запись зрителя — по `withActive`. */
const world = () =>
  new StreamsWorld().withStream(streamOf(1)).withGroupInvite(INVITE);

describe('«Вы записаны» — данные', () => {
  test('живая запись этого потока и ссылка школы пришла — название, начало и groupInviteUrl', async () => {
    const kit = world().withActive(VIEWER, STREAM).kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      enrolled: { title: 'Поток 1', startDate: START, groupInviteUrl: INVITE },
    });
    expect(
      kit.ucs.calls
        .filter((call) => call.uc === 'getGroupInvite')
        .map((call) => call.input),
    ).toEqual([{}]);
  });

  test('ссылка не пришла (основания нет или школа её не задала) — groupInviteUrl в данных нет', async () => {
    const kit = new StreamsWorld()
      .withStream(streamOf(1))
      .withActive(VIEWER, STREAM)
      .kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      enrolled: { title: 'Поток 1', startDate: START },
    });
  });

  test('ссылка группы самого потока экраном не читается: ссылки школы нет — в данных пусто, поток её не подменяет', async () => {
    const kit = new StreamsWorld()
      .withStream(streamOf(1, { telegramGroupInvite: STREAM_GROUP }))
      .withActive(VIEWER, STREAM)
      .kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      enrolled: { title: 'Поток 1', startDate: START },
    });
    expect(JSON.stringify(screen.view())).not.toContain(STREAM_GROUP);
  });

  test('записи нет (адрес открыт по ссылке посторонним) — данных нет, ссылка школы не раскрыта даже при ответе getGroupInvite', async () => {
    const screen = await open(world().kit());

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toStrictEqual({});
    expect(JSON.stringify(screen.view())).not.toContain(INVITE);
    expect(JSON.stringify(screen.view())).not.toContain('Поток 1');
  });

  test('живая запись в другом потоке — данных этого потока нет, ссылка школы не раскрыта', async () => {
    const kit = world()
      .withStream(streamOf(2))
      .withActive(VIEWER, streamId(2))
      .kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({});
    expect(JSON.stringify(screen.view())).not.toContain(INVITE);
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
  test('записался на экране записи, перешёл по исходу — экран показывает его только что созданную запись и ссылку школы', async () => {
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
    expect(screen.view().data).toStrictEqual({
      enrolled: { title: 'Поток 1', startDate: START, groupInviteUrl: INVITE },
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
