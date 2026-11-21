import { describe, expect, test } from 'bun:test';
import type { U7BotController } from '../core/u7-bot-controller';
import { userActor } from '../core/user-actor.test-kit';
import { Handoffs } from './handoffs';
import { SchoolBridgeController } from './school-bridge-controller';

// Мост-контроллер `school`: меню — прежняя кнопка «🏫 Школа». Группа
// сообщества — сигналы `dmg-ui` (`src/ui/bot/open-school-community-story.test.ts`).
// Переходы через якорь проверяет мир моста (school-bridge-story.test.ts).

/** Мост-контроллер через контракт контроллера: так его зовёт uiApp. */
const bridgeController = (): U7BotController =>
  new SchoolBridgeController(new Handoffs());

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
});
