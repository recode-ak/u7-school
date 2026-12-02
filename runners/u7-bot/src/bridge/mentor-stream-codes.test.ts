import { describe, expect, test } from 'bun:test';
import { MentorStreamCodes } from './mentor-stream-codes';

// Перевод старых менторских кодов (`mentor:view-stream-mentor:*`,
// `mentor:activate-stream:*` из прошлых сообщений) в путь беседы:
// `MentorController` отдаёт результат как `delegate`, беседа открывает экран.
// Вход — код без имени контроллера (так его отдаёт uiApp). Карточка, программа
// и детали потока идут через якорь моста `stream`, студенты — экран монитора
// `mentor`: у моста `stream` те же коды ведут туда же. Ни одно действие код не
// исполняет: перевод только выбирает экран.

const STREAM = 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1';
const PROJECT = 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1';
const STUDENT = 'f0f0f0f0-f0f0-4f0f-8f0f-f0f0f0f0f0f0';
const CARD = `stream:bridge:card:${STREAM}`;
const PROGRAM = `stream:bridge:program:${STREAM}`;

describe('MentorStreamCodes: программа потока', () => {
  test('program — программа потока', () => {
    expect(MentorStreamCodes.of(`view-stream-mentor:program:${STREAM}`)).toBe(
      PROGRAM,
    );
  });

  test('prog — программа потока: листание уровней в коде прошлой карточки, хвост адреса не переносится', () => {
    expect(MentorStreamCodes.of(`view-stream-mentor:prog:${STREAM}`)).toBe(
      PROGRAM,
    );
    for (const tail of [
      `project:${PROJECT}`,
      `lesson:${PROJECT}`,
      `step:${PROJECT}:лишнее`,
      'root',
    ]) {
      expect(
        MentorStreamCodes.of(`view-stream-mentor:prog:${STREAM}:${tail}`),
      ).toBe(PROGRAM);
    }
  });
});

describe('MentorStreamCodes: карточка и детали потока', () => {
  test('details — детали потока', () => {
    expect(MentorStreamCodes.of(`view-stream-mentor:details:${STREAM}`)).toBe(
      `stream:bridge:details:${STREAM}`,
    );
  });

  for (const action of [
    'view',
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

  test('activate — карточка потока: запуск не исполняется', () => {
    expect(MentorStreamCodes.of(`activate-stream:activate:${STREAM}`)).toBe(
      CARD,
    );
  });
});

describe('MentorStreamCodes: студенты — экран монитора mentor', () => {
  test('students — публичный список студентов потока', () => {
    expect(MentorStreamCodes.of(`view-stream-mentor:students:${STREAM}`)).toBe(
      `mentor:monitor:students:${STREAM}`,
    );
  });

  test('student-detail — карточка студента в мониторе', () => {
    expect(
      MentorStreamCodes.of(`view-stream-mentor:student-detail:${STUDENT}`),
    ).toBe(`mentor:monitor:detail:${STUDENT}`);
  });
});

describe('MentorStreamCodes: мастер создания потока из прошлых сообщений', () => {
  test('кнопка «➕ Создать поток» старого подменю — якорь create, id не нужен', () => {
    expect(MentorStreamCodes.of('create-stream:start')).toBe(
      'stream:bridge:create',
    );
  });

  test.each([
    'create-stream:accept',
    'create-stream:skip',
    'create-stream:confirm',
    'create-stream:step:1',
    'create-stream',
  ])(
    'шаг старого мастера «%s» не переводится: прежнее «неизвестная команда»',
    (data) => {
      expect(MentorStreamCodes.of(data)).toBeUndefined();
    },
  );
});

describe('MentorStreamCodes: коды, которые класс не берёт', () => {
  const NOT_MINE: ReadonlyArray<readonly [string, string]> = [
    ['id не uuid (view-stream-mentor)', 'view-stream-mentor:view:не-uuid'],
    ['id не uuid (program)', 'view-stream-mentor:program:не-uuid'],
    ['id не uuid (prog)', 'view-stream-mentor:prog:не-uuid:project:1'],
    ['id не uuid (students)', 'view-stream-mentor:students:не-uuid'],
    [
      'id не uuid (student-detail)',
      'view-stream-mentor:student-detail:не-uuid',
    ],
    ['id не uuid (activate-stream)', 'activate-stream:activate:не-uuid'],
    ['пустой id', 'view-stream-mentor:view:'],
    ['id нет вовсе', 'view-stream-mentor:view'],
    ['uuid с лишним хвостом в id', `view-stream-mentor:view:${STREAM}x`],
    ['хвост у действия карточки', `view-stream-mentor:view:${STREAM}:лишнее`],
    ['список потоков ментора', 'my-streams:list'],
    ['монитор студентов', `monitor:students:${STREAM}`],
    ['подменю', 'submenu:start'],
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
