import { describe, expect, test } from 'bun:test';
import { StreamLeftScreenDef } from '@u7-scl/ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  movedTo,
  StreamsWorld,
  streamId,
  subjectContext,
} from '../streams-world.test-kit';

// Код экрана «Вы покинули учёбу»: ничего не читает (прощание после самовыхода;
// запись и событие `abandoned` уже в домене), действия — карточка потока и
// главное меню.

const trace = requestTrace('r-act');
const STREAM = streamId(1);

const open = (kit: RuntimeKit) =>
  kit.runtime.open(
    StreamLeftScreenDef.at({ streamId: STREAM }),
    RuntimeKit.options(subjectContext()),
  );

describe('«Вы покинули учёбу»', () => {
  test('открывается без чтений: данных нет, вызовов UC нет', async () => {
    const kit = new StreamsWorld().kit();

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toStrictEqual({});
    expect(kit.ucs.calls).toEqual([]);
  });

  test('«К потоку» и «Главное меню» — оба доступны', async () => {
    const screen = await open(new StreamsWorld().kit());

    expect(screen.view().actions.map((action) => action.name)).toEqual([
      'toStream',
      'mainMenu',
    ]);
  });

  test('«К потоку» — переход на карточку этого потока', async () => {
    const screen = await open(new StreamsWorld().kit());

    const outcome = await screen.act({
      action: 'toStream',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamCard', { streamId: STREAM }));
  });

  test('«Главное меню» — выход без данных', async () => {
    const screen = await open(new StreamsWorld().kit());

    const outcome = await screen.act({
      action: 'mainMenu',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'exited', exit: 'mainMenu' });
  });
});
