import { describe, expect, test } from 'bun:test';
import { StreamNextChosenScreenDef } from '@u7-scl/ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  MODULE_TITLE,
  movedTo,
  type NextPreference,
  type RecordStatus,
  StreamsWorld,
  streamId,
  streamOf,
  subjectContext,
  VIEWER,
} from '../streams-world.test-kit';

// Код итога выбора «Что дальше?»: выбор своей записи и что из него следует.
// «Дальше» — следующий модуль курса (или признак последнего), «не решил» —
// день удаления темы; ссылка в группу — только после «дальше» или
// «повторить». У выпускника выбор есть всегда (по умолчанию — «не решил»);
// без него — запись идёт или её нет — только название потока. Тексты —
// в `stream-next-chosen.view.test.ts`.

const trace = requestTrace('r-act');
const STREAM = streamId(1);
const INVITE = 'https://t.me/+schoolStudentsInvite';

/** Мир с потоком 1 и записью зрителя; нет `status` — записи нет. */
const world = (status?: RecordStatus, preference?: NextPreference) => {
  const base = new StreamsWorld().withStream(
    streamOf(1, { topicRemovalDay: '2026-12-11' }),
  );
  return status === undefined
    ? base
    : base.withRecord(STREAM, status, preference);
};

const open = (kit: RuntimeKit) =>
  kit.runtime.open(
    StreamNextChosenScreenDef.at({ streamId: STREAM }),
    RuntimeKit.options(subjectContext(VIEWER)),
  );

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

describe('итог выбора — данные по выбору', () => {
  test('«дальше»: выбор, следующий модуль и ссылка в группу', async () => {
    const kit = world('advanced', 'wants_next')
      .withNextModule()
      .withGroupInvite(INVITE)
      .kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      streamTitle: 'Поток 1',
      choice: {
        preference: 'wants_next',
        nextModuleTitle: MODULE_TITLE,
        groupInviteUrl: INVITE,
      },
    });
  });

  test('«дальше» после последнего модуля курса: признак последнего, названия нет', async () => {
    const screen = await open(world('advanced', 'wants_next').kit());

    expect(screen.view().data).toMatchObject({
      choice: { preference: 'wants_next', isLastModule: true },
    });
  });

  test('«повторить»: ссылка в группу, курс о следующем модуле не спрашивается', async () => {
    const kit = world('not_advanced', 'wants_repeat')
      .withGroupInvite(INVITE)
      .kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      streamTitle: 'Поток 1',
      choice: { preference: 'wants_repeat', groupInviteUrl: INVITE },
    });
    expect(callsOf(kit, 'getModulePlace')).toEqual([]);
  });

  test('«не решил»: день удаления темы, ссылки в группу нет и она не читается', async () => {
    const kit = world('advanced', 'undecided').withGroupInvite(INVITE).kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      streamTitle: 'Поток 1',
      choice: { preference: 'undecided', topicRemovalDay: '2026-12-11' },
    });
    expect(callsOf(kit, 'getGroupInvite')).toEqual([]);
  });

  test('«дальше», ссылка не пришла: поля ссылки нет', async () => {
    const screen = await open(world('advanced', 'wants_next').kit());

    expect(screen.view().data).not.toHaveProperty('choice.groupInviteUrl');
  });

  test.each([
    ['запись идёт', 'active', undefined],
    ['записи нет', undefined, undefined],
  ] as const)('%s: только название потока', async (_name, status, pref) => {
    const screen = await open(world(status, pref).kit());

    expect(screen.view().data).toStrictEqual({ streamTitle: 'Поток 1' });
  });
});

describe('итог выбора — «📋 К потоку»', () => {
  test('переход на карточку этого потока', async () => {
    const screen = await open(world('advanced', 'wants_next').kit());

    const outcome = await screen.act({
      action: 'toStream',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamCard', { streamId: STREAM }));
  });
});
