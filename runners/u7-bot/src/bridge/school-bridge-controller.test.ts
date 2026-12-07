import { describe, expect, test } from 'bun:test';
import { OpenSchoolUiSetDef, SchoolHubScreenDef } from '@u7-scl/ui';
import { AddressCodec } from 'dmg-ui';
import type { U7BotController } from '../core/u7-bot-controller';
import { userActor } from '../core/user-actor.test-kit';
import type { CommandUpdate } from '../legacy-ui';
import { Handoffs } from './handoffs';
import { SchoolBridgeController } from './school-bridge-controller';

// Мост-контроллер `school`: якорь `open`
// передаёт собеседника в беседу с явным адресом хаба школы (вход `start` ведёт
// на главное меню, а школа через мост открывает хаб); якорь `hold` занимает
// путь старой сессии без передачи; `/link` на экране старого — ответ без
// ссылки. Группа
// сообщества — сигналы `dmg-ui` (`src/ui/open-school-bot-community.test.ts`).
// Переходы через якорь проверяет мир моста (transition-bridge-story.test.ts).

/** Мост-контроллер через контракт контроллера: так его зовёт uiApp. */
const bridgeController = (handoffs = new Handoffs()): U7BotController =>
  new SchoolBridgeController(handoffs);

const HUB = new AddressCodec(OpenSchoolUiSetDef).encode(
  SchoolHubScreenDef.at({}),
);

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

  // Вход `start` беседы — главное меню: так «⬅️ Меню» анкеты и прошлые кнопки
  // `app:main-menu` и `app:help` (через `U7BotUiApp`) возвращают в меню беседы.
  test('якорь menu — передача в беседу без адреса: вход start, то есть главное меню', async () => {
    const handoffs = new Handoffs();

    const response = await bridgeController(handoffs).handleCallback(
      'bridge:menu',
      actor,
      {},
    );

    expect(response).toEqual({});
    expect(handoffs.take('1001')).toStrictEqual({ to: 'openSchool' });
  });

  test('якорь open — передача в беседу с адресом хаба школы, а не вход «в начало»', async () => {
    const handoffs = new Handoffs();

    const response = await bridgeController(handoffs).handleCallback(
      'bridge:open',
      actor,
      {},
    );

    expect(response).toEqual({});
    expect(handoffs.take('1001')).toEqual({ to: 'openSchool', address: HUB });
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
