import { describe, expect, test } from 'bun:test';
import { movedTo } from '@u7-scl/fe-app/testing';
import { StreamLeftScreenDef } from '@u7-scl/ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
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
  test('«К потоку» и «Главное меню» — оба доступны', async () => {
    const screen = await open(new StreamsWorld().kit());

    expect(screen.view().actions.map((action) => action.name)).toEqual([
      'toStream',
      'mainMenu',
    ]);
  });

  test.each([['mainMenu', { kind: 'exited', exit: 'mainMenu' }]] as const)(
    'дверь «%s» → выход',
    async (action, expected) => {
      const screen = await open(new StreamsWorld().kit());

      expect(await screen.act({ action, revision: 1, trace })).toEqual(
        expected,
      );
    },
  );

  test('«К потоку» — переход на карточку этого потока', async () => {
    const screen = await open(new StreamsWorld().kit());

    const outcome = await screen.act({
      action: 'toStream',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamCard', { streamId: STREAM }));
  });
});
