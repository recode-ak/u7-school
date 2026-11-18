import { afterEach, describe, expect, mock, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/app';
import { ConsoleLogger, setGlobalLogger } from '@u7-scl/core/shared';
import { BotRequestContext } from '@u7-scl/core/ui';
import {
  AddRoleToUserUcDef,
  GetUserByTelegramIdUcDef,
  RemoveRoleFromUserUcDef,
  UserModuleDef,
} from '@u7-scl/domain/user/contract';
import {
  dmgDispatch,
  refuse,
} from '../controllers/streams/stories/stream-dmg.test-kit';
import type { U7BotController } from '../core/u7-bot-controller';
import { userActor } from '../core/user-actor.test-kit';
import { Handoffs } from './handoffs';
import { SchoolBridgeController } from './school-bridge-controller';

// Мост-контроллер `school`: меню — прежняя кнопка «🏫 Школа», группа
// сообщества (роль SUBSCRIBER) — как у прежнего контроллера, чужая — дальше по цепочке.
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
  });

  describe('handleMessengerEvent', () => {
    // Тесты warn подменяют глобальный логгер — возвращаем обычный.
    afterEach(() => {
      setGlobalLogger(new ConsoleLogger());
    });

    const ADMIN_UUID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const TARGET_UUID = '77777777-7777-4777-8777-777777777777';

    const targetView = {
      uuid: TARGET_UUID,
      name: 'Иван',
      telegramId: 777,
      roles: ['GUEST'],
      createdAt: 1,
      updatedAt: 1,
      version: 0,
    };

    /** Ответы модуля `user`: `777` известен, остальные — `USER_NOT_FOUND`. */
    function setupController(answers: Record<string, () => unknown> = {}) {
      const controller = new SchoolBridgeController(new Handoffs());
      const dispatch = dmgDispatch(
        {
          getUserByTelegramId: (input) =>
            (input as { telegramId: number }).telegramId === 777
              ? targetView
              : refuse('USER_NOT_FOUND', 'not_found'),
          addRoleToUser: () => targetView,
          removeRoleFromUser: () => targetView,
          ...answers,
        },
        [UserModuleDef],
      );
      const resolve = mock(async (uuid: string | undefined) => ({ uuid }));

      controller.init({
        school: TEST_SCHOOL,
        appApi: { dispatch },
        callers: { resolve },
        botAdminUuid: ADMIN_UUID,
      } as any);

      const commands = () => dispatch.mock.calls.map((c) => c[1]);
      const callerUuids = () => resolve.mock.calls.map((c) => c[0]);
      return { controller, commands, callerUuids };
    }

    const lookup = GetUserByTelegramIdUcDef.command({ telegramId: 777 });
    const subscriberCmd = {
      userId: TARGET_UUID,
      role: 'SUBSCRIBER' as const,
    };

    test('bot_membership(status: added) в группе школы выдаёт роль SUBSCRIBER от botAdminUuid и возвращает stop', async () => {
      const { controller, commands, callerUuids } = setupController();

      const result = await controller.handleMessengerEvent({
        kind: 'bot_membership',
        chatId: String(TEST_SCHOOL.communityGroup.id),
        status: 'added',
        byUser: { id: 777, firstName: 'Иван' },
      });

      expect(result).toBe('stop');
      expect(commands()).toEqual([
        lookup,
        AddRoleToUserUcDef.command(subscriberCmd),
      ]);
      expect(callerUuids()).toEqual([undefined, ADMIN_UUID]);
    });

    test('member_joined в группе школы выдаёт роль SUBSCRIBER и возвращает stop', async () => {
      const { controller, commands } = setupController();

      const result = await controller.handleMessengerEvent({
        kind: 'member_joined',
        chatId: String(TEST_SCHOOL.communityGroup.id),
        user: { id: 777, firstName: 'Иван' },
      });

      expect(result).toBe('stop');
      expect(commands()).toEqual([
        lookup,
        AddRoleToUserUcDef.command(subscriberCmd),
      ]);
    });

    test('member_left в группе школы снимает роль SUBSCRIBER и возвращает stop', async () => {
      const { controller, commands, callerUuids } = setupController();

      const result = await controller.handleMessengerEvent({
        kind: 'member_left',
        chatId: String(TEST_SCHOOL.communityGroup.id),
        user: { id: 777, firstName: 'Иван' },
      });

      expect(result).toBe('stop');
      expect(commands()).toEqual([
        lookup,
        RemoveRoleFromUserUcDef.command(subscriberCmd),
      ]);
      expect(callerUuids()).toEqual([undefined, ADMIN_UUID]);
    });

    test('bot_membership(status: removed) в группе школы возвращает stop без вызовов user', async () => {
      const { controller, commands } = setupController();

      const result = await controller.handleMessengerEvent({
        kind: 'bot_membership',
        chatId: String(TEST_SCHOOL.communityGroup.id),
        status: 'removed',
        byUser: { id: 777, firstName: 'Иван' },
      });

      expect(result).toBe('stop');
      expect(commands()).toEqual([]);
    });

    test('события в чужой группе возвращают pass и не вызывают user', async () => {
      const { controller, commands } = setupController();

      const result = await controller.handleMessengerEvent({
        kind: 'member_joined',
        chatId: '-999999999',
        user: { id: 777, firstName: 'Иван' },
      });

      expect(result).toBe('pass');
      expect(commands()).toEqual([]);
    });

    test('нет пользователя с таким telegramId — пропуск: stop, роль не меняется', async () => {
      const { controller, commands } = setupController();

      const result = await controller.handleMessengerEvent({
        kind: 'member_joined',
        chatId: String(TEST_SCHOOL.communityGroup.id),
        user: { id: 404, firstName: 'Чужой' },
      });

      expect(result).toBe('stop');
      expect(commands()).toEqual([
        GetUserByTelegramIdUcDef.command({ telegramId: 404 }),
      ]);
    });

    test('Err поиска (не NOT_FOUND) — warn «Ошибка при обработке события…» и stop', async () => {
      const warn = mock(() => {});
      setGlobalLogger({ warn } as never);
      const { controller } = setupController({
        getUserByTelegramId: () => refuse('CORE_INTERNAL', 'internal'),
      });

      const result = await BotRequestContext.run(1, () =>
        controller.handleMessengerEvent({
          kind: 'member_joined',
          chatId: String(TEST_SCHOOL.communityGroup.id),
          user: { id: 777, firstName: 'Иван' },
        }),
      );

      expect(result).toBe('stop');
      expect(warn).toHaveBeenCalledTimes(1);
      const [source, message] = warn.mock.calls[0] as unknown as string[];
      expect(source).toBe('school-controller');
      expect(message).toContain('Ошибка при обработке события школьной группы');
    });

    test('отказ выдачи роли — warn «Ошибка при обработке события…» и stop', async () => {
      const warn = mock(() => {});
      setGlobalLogger({ warn } as never);
      const { controller } = setupController({
        addRoleToUser: () => refuse('CORE_ACCESS_DENIED', 'access_denied'),
      });

      const result = await BotRequestContext.run(1, () =>
        controller.handleMessengerEvent({
          kind: 'member_joined',
          chatId: String(TEST_SCHOOL.communityGroup.id),
          user: { id: 777, firstName: 'Иван' },
        }),
      );

      expect(result).toBe('stop');
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
