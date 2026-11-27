import { describe, expect, test } from 'bun:test';
import {
  CourseCardScreenDef,
  CourseWishScreenDef,
  ModuleWishScreenDef,
  OpenSchoolUiSetDef,
} from '@u7-scl/ui';
import { AddressCodec, type AddressJson } from 'dmg-ui';
import type { U7BotController } from '../core/u7-bot-controller';
import { userActor } from '../core/user-actor.test-kit';
import { CourseBridgeController } from './course-bridge-controller';
import { Handoffs } from './handoffs';

// Мост-контроллер `course`: кнопка «📖 Курсы» меню, любой код `course:*`
// ведёт на свой якорь с целью, на якоре — передача «в беседу» с адресом
// экрана. Сквозные переходы — tests/e2e/courses-bridge.e2e.test.ts.

const PEER = '1001';
const MODULE_ID = 'a0a0a0a0-a0a0-a0a0-a0a0-a0a0a0a0a0a0';
const COURSE_ID = 'fafafafa-baba-4aba-8aba-babababababa';
const ANCHOR_PREFIX = 'course:bridge:';

const codec = new AddressCodec(OpenSchoolUiSetDef);
const CATALOG = codec.encode(CourseCardScreenDef.at({}));
const MODULE_WISH = codec.encode(
  ModuleWishScreenDef.at({ moduleId: MODULE_ID }),
);
const COURSE_WISH = codec.encode(
  CourseWishScreenDef.at({ courseId: COURSE_ID }),
);

const actor = userActor({
  uuid: '11111111-1111-4111-8111-111111111111',
  name: 'Гость',
  telegramId: Number(PEER),
  roles: ['GUEST'],
});

/**
 * Нажатие кода прежней кнопки (без префикса контроллера — так его отдаёт
 * uiApp): ответ-делегат на якорь, затем сам якорь — и передача собеседника.
 */
const press = async (data: string) => {
  const handoffs = new Handoffs();
  const controller: U7BotController = new CourseBridgeController(handoffs);
  const first = await controller.handleCallback(data, actor, {});
  const path = first.delegate?.path ?? '';
  const anchor = await controller.handleCallback(
    path.slice('course:'.length),
    actor,
    {},
  );
  return { path, anchor, handoff: handoffs.take(PEER) };
};

describe('CourseBridgeController', () => {
  test('menuButtons — копия прежней кнопки «📖 Курсы» с теми же полями', async () => {
    const controller: U7BotController = new CourseBridgeController(
      new Handoffs(),
    );

    const buttons = await controller.menuButtons(actor);

    expect(buttons).toEqual([
      {
        kind: 'callback',
        text: '📖 Курсы',
        action: 'course:course-catalog:list',
        priority: 12,
        description: '📖 Курсы — каталог учебных курсов и их структура',
      },
    ]);
  });

  const TARGETS: ReadonlyArray<readonly [string, string, AddressJson]> = [
    ['желание модуля', `course-catalog:wish:${MODULE_ID}`, MODULE_WISH],
    [
      'отмена желания модуля',
      `course-catalog:cancel-mod:${MODULE_ID}`,
      MODULE_WISH,
    ],
    ['отмена желания курса', `course-catalog:cancel:${COURSE_ID}`, COURSE_WISH],
    ['запись на курс', `course-catalog:apply:${COURSE_ID}`, COURSE_WISH],
  ];

  for (const [title, data, address] of TARGETS) {
    test(`${title}: код делегируется на якорь, на якоре — передача на экран желания`, async () => {
      const { path, anchor, handoff } = await press(data);

      expect(path.startsWith(ANCHOR_PREFIX)).toBe(true);
      expect(anchor).toEqual({});
      expect(handoff).toEqual({ to: 'openSchool', address });
    });
  }

  test('известное действие с id не uuid — каталог, без броска', async () => {
    const codes = ['course-catalog:wish:не-uuid', 'course-catalog:apply:x'];

    const handoffs = [];
    for (const data of codes) handoffs.push((await press(data)).handoff);

    expect(handoffs).toEqual(
      codes.map(() => ({ to: 'openSchool', address: CATALOG })),
    );
  });

  test('список, уровни каталога и неизвестные коды — передача на каталог', async () => {
    const codes = [
      'course-catalog:list',
      `course-catalog:lessons:${MODULE_ID}`,
      'course-catalog:course:1',
      'ничего:не:значит',
    ];

    const handoffs = [];
    for (const data of codes) handoffs.push((await press(data)).handoff);

    expect(handoffs).toEqual(
      codes.map(() => ({ to: 'openSchool', address: CATALOG })),
    );
  });
});
