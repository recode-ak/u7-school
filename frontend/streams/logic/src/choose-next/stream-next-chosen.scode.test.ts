import { describe, expect, test } from 'bun:test';
import { movedTo } from '@u7-scl/fe-app/testing';
import { StreamNextChosenScreenDef } from '@u7-scl/ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  MODULE_TITLE,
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
// день удаления темы. Ссылки в группу нет: выпускник в группе с записи, а
// если вышел — ссылку даст ментор. У выпускника выбор есть всегда (по умолчанию — «не решил»);
// без него — запись идёт или её нет — только название потока. Тексты —
// в `stream-next-chosen.view.test.ts`.

const trace = requestTrace('r-act');
const STREAM = streamId(1);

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
  test('«дальше»: выбор и следующий модуль', async () => {
    const screen = await open(
      world('advanced', 'wants_next').withNextModule().kit(),
    );

    expect(screen.view().data).toStrictEqual({
      streamTitle: 'Поток 1',
      choice: { preference: 'wants_next', nextModuleTitle: MODULE_TITLE },
    });
  });

  test('«повторить»: только выбор — следующий модуль не читается', async () => {
    const kit = world('not_advanced', 'wants_repeat').kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      streamTitle: 'Поток 1',
      choice: { preference: 'wants_repeat' },
    });
    expect(callsOf(kit, 'getModulePlace')).toEqual([]);
  });

  test('«не решил»: день удаления темы', async () => {
    const screen = await open(world('advanced', 'undecided').kit());

    expect(screen.view().data).toStrictEqual({
      streamTitle: 'Поток 1',
      choice: { preference: 'undecided', topicRemovalDay: '2026-12-11' },
    });
  });

  test('выбора нет (запись идёт): только название потока', async () => {
    const screen = await open(world('active').kit());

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
