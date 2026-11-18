import { describe, expect, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/app';
import { SchoolController } from '../controllers/school/controller';
import type { U7BotController } from '../core/u7-bot-controller';
import { userActor } from '../core/user-actor.test-kit';
import { Handoffs } from './handoffs';
import { SchoolBridgeController } from './school-bridge-controller';

// Мост-контроллер `school`: меню — прежняя кнопка «🏫 Школа», события
// мессенджера — следующему контроллеру цепочки.
// Переходы через якорь проверяет мир моста (school-bridge.story.test.ts).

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
    expect(buttons).toEqual(await new SchoolController().menuButtons(actor));
  });

  test('событие мессенджера, в том числе группы сообщества, — дальше по цепочке', async () => {
    const controller = bridgeController();

    const reaction = await controller.handleMessengerEvent?.({
      kind: 'member_joined',
      chatId: String(TEST_SCHOOL.communityGroup.id),
      user: { id: 1001, firstName: 'Гость' },
    });

    expect(reaction).toBe('pass');
  });
});
