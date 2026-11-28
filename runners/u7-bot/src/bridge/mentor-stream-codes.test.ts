import { describe, expect, test } from 'bun:test';
import { MentorStreamCodes } from './mentor-stream-codes';

// Перевод старых менторских кодов (`mentor:view-stream-mentor:*`,
// `mentor:activate-stream:*` из прошлых сообщений) в код карточки потока:
// `MentorController` отдаёт результат как `delegate`, мост-контроллер `stream`
// открывает экран беседы. Вход — код без имени контроллера (так его отдаёт
// uiApp), выход — полный код `stream:view-stream:<действие>:<id>` либо
// `undefined`: код не из этого класса или id не uuid — прежнее поведение
// контроллера. Ни одно действие код не исполняет: перевод только выбирает экран.

const STREAM = 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1';
const CARD = `stream:view-stream:view:${STREAM}`;

describe('MentorStreamCodes.of: коды view-stream-mentor', () => {
  test('program — программа потока', () => {
    expect(MentorStreamCodes.of(`view-stream-mentor:program:${STREAM}`)).toBe(
      `stream:view-stream:program:${STREAM}`,
    );
  });

  test('details — детали потока', () => {
    expect(MentorStreamCodes.of(`view-stream-mentor:details:${STREAM}`)).toBe(
      `stream:view-stream:details:${STREAM}`,
    );
  });

  for (const action of [
    'view',
    'students',
    'complete',
    'complete-confirm',
    'archive',
    'archive-confirm',
  ]) {
    test(`${action} — карточка потока: завершение и архив не исполняются, их подтверждение — на экране беседы`, () => {
      expect(
        MentorStreamCodes.of(`view-stream-mentor:${action}:${STREAM}`),
      ).toBe(CARD);
    });
  }
});

describe('MentorStreamCodes.of: коды activate-stream', () => {
  test('activate — карточка потока: запуск не исполняется', () => {
    expect(MentorStreamCodes.of(`activate-stream:activate:${STREAM}`)).toBe(
      CARD,
    );
  });
});

describe('MentorStreamCodes.of: коды, которые класс не берёт', () => {
  const NOT_MINE: ReadonlyArray<readonly [string, string]> = [
    ['id не uuid (view-stream-mentor)', 'view-stream-mentor:view:не-uuid'],
    ['id не uuid (program)', 'view-stream-mentor:program:не-uuid'],
    ['id не uuid (activate-stream)', 'activate-stream:activate:не-uuid'],
    ['пустой id', 'view-stream-mentor:view:'],
    ['id нет вовсе', 'view-stream-mentor:view'],
    ['uuid с лишним хвостом в id', `view-stream-mentor:view:${STREAM}x`],
    ['список потоков ментора', 'my-streams:list'],
    ['монитор студентов', `monitor:students:${STREAM}`],
    ['подменю', 'submenu:start'],
    ['мастер создания потока', 'create-stream:start'],
    [
      'код нового вида с префиксом контроллера',
      `stream:view-stream:view:${STREAM}`,
    ],
    ['пустой код', ''],
  ];

  for (const [title, data] of NOT_MINE) {
    test(`${title} — undefined, прежнее поведение контроллера`, () => {
      expect(MentorStreamCodes.of(data)).toBeUndefined();
    });
  }
});
