import { describe, expect, test } from 'bun:test';
import type { U7BotController } from '../core/u7-bot-controller';
import { userActor } from '../core/user-actor.test-kit';
import type { CommandUpdate } from '../legacy-ui';
import { Handoffs } from './handoffs';
import { SchoolBridgeController } from './school-bridge-controller';

// Мост-контроллер `school`: меню — прежняя кнопка «🏫 Школа»; якорь `hold`
// занимает путь старой сессии без передачи; `/link` на экране старого — ответ
// без ссылки. Группа
// сообщества — сигналы `dmg-ui` (`src/ui/open-school-bot-community.test.ts`).
// Переходы через якорь проверяет мир моста (transition-bridge-story.test.ts).

/** Мост-контроллер через контракт контроллера: так его зовёт uiApp. */
const bridgeController = (handoffs = new Handoffs()): U7BotController =>
  new SchoolBridgeController(handoffs);

const link: CommandUpdate = {
  type: 'command',
  command: 'link',
  args: '',
  telegramId: 1001,
};

const actor = userActor({
  uuid: '11111111-1111-4111-8111-111111111111',
  name: 'Гость',
  telegramId: 1001,
  roles: ['GUEST'],
});

describe('SchoolBridgeController', () => {
  test('menuButtons — прежняя кнопка «🏫 Школа» с теми же полями', async () => {
    const controller = bridgeController();

    const buttons = await controller.menuButtons(actor);

    expect(buttons).toEqual([
      {
        kind: 'callback',
        text: '🏫 Школа',
        action: 'school:hub:open',
        priority: 10,
        description:
          '🏫 Школа — визитная карточка, менторы, потоки и сообщество',
      },
    ]);
  });

  test('якорь hold — ответ без экрана, передачи нет', async () => {
    const handoffs = new Handoffs();

    const response = await bridgeController(handoffs).handleCallback(
      'bridge:hold',
      actor,
      {},
    );

    expect(response).toEqual({});
    expect(handoffs.take('1001')).toBeUndefined();
  });

  test('/link — stop с заметкой «ссылку можно получить только на экранах школы, потоков, учёбы, курсов и отзывов»', async () => {
    const reaction = await bridgeController().handleCommand(link, actor, {
      dialog: { path: 'app/menu', seq: 1 },
    });

    if (reaction.reaction !== 'stop') throw new Error('ожидался stop');
    expect(String(reaction.response.notify?.text)).toContain(
      'Ссылку можно получить только на экранах школы, потоков, учёбы, курсов и отзывов',
    );
    expect(reaction.response.screen).toBeUndefined();
  });
});
