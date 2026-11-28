import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import {
  GetStreamUcDef,
  GetStudentByUserUcDef,
  GetStudentProgressUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import { BRIDGE_PATHS } from '../../src/bridge/bridge.const';
import { type BridgePerson, BridgeWorld } from '../helpers/bridge-world';
import { waitUntil } from '../helpers/wait-until';

// Мост-контроллер `stream` (Ф7 трека streams-dmg-ui): кнопки старого механизма
// из прошлых сообщений ведут на ближайший экран беседы и ничего не исполняют.
// Экраны, права и тексты проверены в `frontend/streams`; здесь — таблица
// кодов, неисполнение подтверждающих кодов, `/link`, текст на экране записи и
// ожидающий ввод старой сессии. Каждый тест: сообщение прошлой жизни бота →
// перезапуск → нажатие.

const GUEST_TG = 1001; // «Гость» — читатель каталога, записывается
const CANDIDATE_TG = 1002; // «Кандидат» — чужой человек
const ANDREY_TG = 1003; // «Андрей» — студент потока 2
const MENTOR_TG = 1004; // «Алексей» — ментор всех потоков мира

/** «JS Core — Поток 2»: идёт обучение, в нём учится Андрей. */
const STREAM = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
const STREAM_TITLE = 'JS Core — Поток 2';
const STREAM_ROW = `🔵 ${STREAM_TITLE}`;
/** Запись Андрея в потоке 2. */
const ANDREY_STUDENT = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0';
/** Запись Марины в потоке 2: чужая для Андрея. */
const FOREIGN_STUDENT = 'f1f1f1f1-f1f1-f1f1-f1f1-f1f1f1f1f1f1';
/** «JS Core — Поток 1»: набор, кодового слова нет. */
const PLAIN_STREAM = 'e0e0e0e0-e0e0-e0e0-e0e0-e0e0e0e0e0e0';
const PLAIN_TITLE = 'JS Core — Поток 1';
const ENROLLING_ROW = `🟡 ${PLAIN_TITLE}`;
/** «JS Core — Поток 5»: набор, слово `secret123`. */
const KEYED_STREAM = 'e4e4e4e4-e4e4-e4e4-e4e4-e4e4e4e4e4e4';
const KEYED_TITLE = 'JS Core — Поток 5';
const KEY = 'secret123';
/** «JS Core — Поток 3»: завершён. */
const DONE_STREAM = 'e2e2e2e2-e2e2-e2e2-e2e2-e2e2e2e2e2e2';
const DONE_TITLE = 'JS Core — Поток 3';
/** Проект программы: валидный uuid без единой записи в мире. */
const PROJECT = 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1';
const UNKNOWN = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
/** «JS Core — Длинная программа»: 24 проекта. */
const LONG_STREAM = 'e6e6e6e6-e6e6-e6e6-e6e6-e6e6e6e6e6e6';

const ANCHOR = 'stream/bridge';
const COMPLETED_TOGGLE = '🟢 Вкл. завершённые';
const ARCHIVED_TOGGLE = '⚫ Вкл. архивированные';
const ENROLL = '📝 Записаться';
const DROP = '🚪 Покинуть учёбу';
const REMOVE = '⚠️ Снять с учёбы';
const LAUNCH = '🚀 Запустить';
const TO_ARCHIVE = '📁 В архив';
const ENROLLED = 'Вы успешно записаны на поток';
const BUTTONS_ONLY =
  'Сейчас я работаю с кнопками — сообщения не принимаются. Наберите /help — справка.';
const LINK_PREFIX = 'start=';

/** Подписи кнопок последнего сообщения человека. */
const labelsOfLast = (person: BridgePerson) =>
  person
    .last()
    .keyboard.flat()
    .map((button) => button.text);

/** Код ссылки из текста заметки `/link`: Telegram мог экранировать знаки. */
function linkCodeOf(text: string): string {
  const raw = text.split(LINK_PREFIX)[1] ?? '';
  return raw.replaceAll('\\', '').split(/\s/)[0] ?? '';
}

type Seed = { readonly world: BridgeWorld; readonly person: BridgePerson };

/**
 * Прошлая кнопка `code` (путь старой сессии — `path`), нажатая после
 * перезапуска бота: так её видит человек, нажавший кнопку из истории чата.
 */
async function tapOld(
  world: BridgeWorld,
  tg: number,
  code: string,
  dialogPath = 'stream/catalog',
): Promise<Seed> {
  const planted = await world.plantLegacyScreen(
    tg,
    { path: dialogPath, seq: 4 },
    { text: 'Кнопка из прошлого', code },
  );
  const restarted = await world.restart();
  const person = restarted.person(tg);
  await person.tap(planted.data, planted.line.message_id);
  return { world: restarted, person };
}

/** Запись студента человека по `GetStudentByUser`: живая, иначе с исходом, нет — `undefined`. */
async function studentOf(world: BridgeWorld, tg: number) {
  const actor = await world.app.userByTelegramId(tg);
  const result = await world.app.apiApp.dispatch(
    StreamModuleDef,
    GetStudentByUserUcDef.command({ userId: actor.user.uuid }),
    actor,
    testTrace(),
  );
  return result.ok ? result.value : undefined;
}

/** Запись студента по её id — глазами ментора. */
async function recordOf(world: BridgeWorld, studentId: string) {
  const mentor = await world.app.userByTelegramId(MENTOR_TG);
  return expectOk(
    await world.app.apiApp.dispatch(
      StreamModuleDef,
      GetStudentProgressUcDef.command({ studentId }),
      mentor,
      testTrace(),
    ),
  ).student;
}

/** Статус потока — глазами ментора. */
async function statusOf(world: BridgeWorld, streamId: string) {
  const mentor = await world.app.userByTelegramId(MENTOR_TG);
  return expectOk(
    await world.app.apiApp.dispatch(
      StreamModuleDef,
      GetStreamUcDef.command({ streamId }),
      mentor,
      testTrace(),
    ),
  ).status;
}

describe('E2E: старые кнопки потоков → экраны беседы (таблица кодов)', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-bridge-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('stream:catalog:list — каталог: оба тумблера; путь старой сессии — якорь stream/bridge', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await tapOld(
      world,
      GUEST_TG,
      'stream:catalog:list',
    ));

    expect(labelsOfLast(guest)).toEqual(
      expect.arrayContaining([
        ENROLLING_ROW,
        STREAM_ROW,
        COMPLETED_TOGGLE,
        ARCHIVED_TOGGLE,
      ]),
    );
    expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
    expect(BRIDGE_PATHS).toContain(ANCHOR);
  });

  test('stream:catalog:list-with-completed — каталог с завершёнными: тумблера завершённых нет, архивный есть', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await tapOld(
      world,
      GUEST_TG,
      'stream:catalog:list-with-completed',
    ));

    const labels = labelsOfLast(guest);
    expect(labels.some((label) => label.endsWith(DONE_TITLE))).toBe(true);
    expect(labels).not.toContain(COMPLETED_TOGGLE);
    expect(labels).toContain(ARCHIVED_TOGGLE);
    expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
  });

  test('stream:catalog:list-with-all — каталог со всеми потоками: тумблеров нет', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await tapOld(
      world,
      GUEST_TG,
      'stream:catalog:list-with-all',
    ));

    const labels = labelsOfLast(guest);
    expect(labels.some((label) => label.endsWith(DONE_TITLE))).toBe(true);
    expect(labels.some((label) => label.endsWith('JS Core — Поток 4'))).toBe(
      true,
    );
    expect(labels).not.toContain(COMPLETED_TOGGLE);
    expect(labels).not.toContain(ARCHIVED_TOGGLE);
    expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
  });

  const TO_CATALOG: ReadonlyArray<readonly [string, string]> = [
    ['неизвестное действие каталога', 'stream:catalog:что-то'],
    ['каталог без действия', 'stream:catalog'],
    ['неизвестное действие карточки', `stream:view-stream:что-то:${STREAM}`],
    ['карточка с id не uuid', 'stream:view-stream:view:не-uuid'],
    ['карточка без id', 'stream:view-stream:view'],
    ['программа с id не uuid', 'stream:view-stream:program:не-uuid'],
    ['список студентов с id не uuid', 'stream:view-stream:students:не-uuid'],
    ['неизвестное действие бездействия', `stream:inactivity:что-то:${STREAM}`],
    ['уход с id не uuid', 'stream:inactivity:drop-student:не-uuid'],
  ];

  for (const [title, code] of TO_CATALOG) {
    test(`${title} (${code}) — каталог, а не ошибка и не «Неизвестная команда»`, async () => {
      let guest: BridgePerson;
      ({ world, person: guest } = await tapOld(world, GUEST_TG, code));

      expect(labelsOfLast(guest)).toEqual(
        expect.arrayContaining([ENROLLING_ROW, STREAM_ROW]),
      );
      expect(guest.last().text).not.toContain('Неизвестная команда');
      expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
    });
  }

  test('stream:view-stream:view:<id> — карточка потока', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await tapOld(
      world,
      GUEST_TG,
      `stream:view-stream:view:${STREAM}`,
    ));

    expect(guest.last().text).toContain(STREAM_TITLE);
    expect(labelsOfLast(guest)).toEqual(
      expect.arrayContaining([
        '📖 Программа модуля',
        '📋 Детали',
        '👥 Студенты',
      ]),
    );
    expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
  });

  test('stream:view-stream:program:<id> — программа потока', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await tapOld(
      world,
      GUEST_TG,
      `stream:view-stream:program:${STREAM}`,
    ));

    expect(guest.last().text).toContain('Программа модуля');
    expect(labelsOfLast(guest)).toContain('1. Введение');
    expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
  });

  for (const tail of [
    `project:${PROJECT}`,
    `lesson:${PROJECT}`,
    `step:${PROJECT}`,
    'root',
  ]) {
    test(`stream:view-stream:prog:<id>:${tail.split(':')[0]}… — верхний уровень программы потока, хвост адреса не переносится`, async () => {
      let guest: BridgePerson;
      ({ world, person: guest } = await tapOld(
        world,
        GUEST_TG,
        `stream:view-stream:prog:${STREAM}:${tail}`,
      ));

      expect(guest.last().text).toContain('Программа модуля');
      expect(labelsOfLast(guest)).toContain('1. Введение');
      expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
    });
  }

  test('stream:view-stream:prog:<id> длинного потока — все 24 проекта на экране программы, листание проектов «След. проект»', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await tapOld(
      world,
      GUEST_TG,
      `stream:view-stream:prog:${LONG_STREAM}`,
    ));

    const projects = labelsOfLast(guest).filter((label) =>
      /^\d+\. /.test(label),
    );
    expect(projects).toHaveLength(24);
    expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);

    await guest.press(projects[0] ?? '');
    expect(guest.last().text).toContain('Проект 1/24');
    expect(labelsOfLast(guest)).toContain('След. проект ▶️');

    await guest.press('След. проект ▶️');

    expect(guest.last().text).toContain('Проект 2/24');
  });

  test('stream:view-stream:details:<id> — детали потока', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await tapOld(
      world,
      GUEST_TG,
      `stream:view-stream:details:${STREAM}`,
    ));

    expect(guest.last().text).toContain(`📋 Детали: ${STREAM_TITLE}`);
    expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
  });

  test('stream:view-stream:cancel:<id> — карточка потока, а не экран записи: отмена ввода ведёт назад', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await tapOld(
      world,
      GUEST_TG,
      `stream:view-stream:cancel:${KEYED_STREAM}`,
    ));

    expect(guest.last().text).toContain(KEYED_TITLE);
    expect(guest.last().text.toLowerCase()).not.toContain('кодовое слово');
    expect(labelsOfLast(guest)).toContain(ENROLL);
    expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
  });

  test('stream:view-stream:students:<id> — монитор студентов потока (mentor), публичный список без кнопок управления', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await tapOld(
      world,
      GUEST_TG,
      `stream:view-stream:students:${STREAM}`,
    ));

    expect(guest.last().text).toContain('Студенты потока');
    expect(guest.last().text).toContain(STREAM_TITLE);
    expect(labelsOfLast(guest)).not.toContain('⛔');
    expect(world.dialogOf(GUEST_TG)?.path).toBe('mentor/monitor');
  });

  test('stream:view-stream:student-detail:<studentId> — карточка студента в мониторе (mentor)', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await tapOld(
      world,
      GUEST_TG,
      `stream:view-stream:student-detail:${ANDREY_STUDENT}`,
    ));

    expect(guest.last().text).toContain('Андрей');
    expect(guest.last().text).toContain('Прогресс студента');
    expect(labelsOfLast(guest)).toEqual(['⬅️ Назад к списку']);
    expect(world.dialogOf(GUEST_TG)?.path).toBe('mentor/monitor');
  });
});

describe('E2E: запись по старой кнопке — экран записи беседы, слово — беседе', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-bridge-enroll-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('stream:view-stream:enroll:<id> — экран записи просит слово, текст идёт беседе: «Вы записаны», студент создан', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await tapOld(
      world,
      GUEST_TG,
      `stream:view-stream:enroll:${KEYED_STREAM}`,
    ));

    expect(guest.last().text.toLowerCase()).toContain('кодовое слово');
    expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
    expect(await studentOf(world, GUEST_TG)).toBeUndefined();

    await guest.say(KEY);

    expect(guest.last().text).toContain(ENROLLED);
    expect(guest.last().text).toContain(KEYED_TITLE);
    expect(await studentOf(world, GUEST_TG)).toMatchObject({
      streamId: KEYED_STREAM,
    });
  });

  test('неверное слово после старой кнопки — «Осталось попыток», запись не создана', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await tapOld(
      world,
      GUEST_TG,
      `stream:view-stream:enroll:${KEYED_STREAM}`,
    ));

    await guest.say('wrong-1');

    expect(guest.last().text).toContain('Осталось попыток: 2');
    expect(await studentOf(world, GUEST_TG)).toBeUndefined();
  });
});

describe('E2E: подтверждающие коды ничего не исполняют', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-bridge-noexec-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  for (const action of ['drop-student', 'drop-student-confirm']) {
    test(`stream:inactivity:${action}:<id> у студента — карточка потока его записи с «Покинуть учёбу», запись жива; id из кода не доверяем`, async () => {
      let andrey: BridgePerson;
      ({ world, person: andrey } = await tapOld(
        world,
        ANDREY_TG,
        // Чужая запись в коде: исход — карточка собственной записи актора.
        `stream:inactivity:${action}:${FOREIGN_STUDENT}`,
      ));

      expect(andrey.last().text).toContain(STREAM_TITLE);
      expect(labelsOfLast(andrey)).toContain(DROP);
      expect(world.dialogOf(ANDREY_TG)?.path).toBe(ANCHOR);
      expect(await recordOf(world, ANDREY_STUDENT)).toMatchObject({
        status: 'active',
      });
      expect(await recordOf(world, FOREIGN_STUDENT)).toMatchObject({
        status: 'advanced',
      });
    });
  }

  test('stream:inactivity:drop-student-confirm:<id> у человека без живой записи — каталог, ничего не исполнено', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await tapOld(
      world,
      GUEST_TG,
      `stream:inactivity:drop-student-confirm:${ANDREY_STUDENT}`,
    ));

    expect(labelsOfLast(guest)).toEqual(
      expect.arrayContaining([ENROLLING_ROW, STREAM_ROW]),
    );
    expect(await recordOf(world, ANDREY_STUDENT)).toMatchObject({
      status: 'active',
    });
  });

  // Код без `-confirm` и свежие дни на экране — streams-inactivity.e2e.
  test('stream:inactivity:mark-abandoned-confirm:<id> у ментора — экран кандидата на снятие с «Снять с учёбы», студент не снят', async () => {
    let mentor: BridgePerson;
    ({ world, person: mentor } = await tapOld(
      world,
      MENTOR_TG,
      `stream:inactivity:mark-abandoned-confirm:${ANDREY_STUDENT}`,
      'stream/inactivity',
    ));

    expect(mentor.last().text).toContain('Андрей');
    expect(mentor.last().text).toContain(STREAM_TITLE);
    expect(labelsOfLast(mentor)).toContain(REMOVE);
    expect(world.dialogOf(MENTOR_TG)?.path).toBe(ANCHOR);
    expect(await recordOf(world, ANDREY_STUDENT)).toMatchObject({
      status: 'active',
    });
  });

  test('stream:inactivity:mark-abandoned-confirm:<id> у не-ментора потока — экран без «Снять с учёбы», студент не снят', async () => {
    let candidate: BridgePerson;
    ({ world, person: candidate } = await tapOld(
      world,
      CANDIDATE_TG,
      `stream:inactivity:mark-abandoned-confirm:${ANDREY_STUDENT}`,
    ));

    expect(labelsOfLast(candidate)).not.toContain(REMOVE);
    expect(await recordOf(world, ANDREY_STUDENT)).toMatchObject({
      status: 'active',
    });
  });

  test('stream:inactivity:mark-abandoned:<id> с записью, которой нет, — каталог', async () => {
    let mentor: BridgePerson;
    ({ world, person: mentor } = await tapOld(
      world,
      MENTOR_TG,
      `stream:inactivity:mark-abandoned:${UNKNOWN}`,
      'stream/inactivity',
    ));

    expect(labelsOfLast(mentor)).toEqual(
      expect.arrayContaining([ENROLLING_ROW, STREAM_ROW]),
    );
    expect(world.dialogOf(MENTOR_TG)?.path).toBe(ANCHOR);
  });

  test('mentor:activate-stream:activate:<id> набора — карточка потока, поток остался в наборе', async () => {
    let mentor: BridgePerson;
    ({ world, person: mentor } = await tapOld(
      world,
      MENTOR_TG,
      `mentor:activate-stream:activate:${PLAIN_STREAM}`,
      'mentor/activate-stream',
    ));

    expect(mentor.last().text).toContain(PLAIN_TITLE);
    expect(labelsOfLast(mentor)).toContain(LAUNCH);
    expect(world.dialogOf(MENTOR_TG)?.path).toBe(ANCHOR);
    expect(await statusOf(world, PLAIN_STREAM)).toBe('enrollment');
  });

  test('mentor:view-stream-mentor:archive-confirm:<id> завершённого потока — карточка потока, архива нет', async () => {
    let mentor: BridgePerson;
    ({ world, person: mentor } = await tapOld(
      world,
      MENTOR_TG,
      `mentor:view-stream-mentor:archive-confirm:${DONE_STREAM}`,
      'mentor/view-stream-mentor',
    ));

    expect(mentor.last().text).toContain(DONE_TITLE);
    expect(labelsOfLast(mentor)).toContain(TO_ARCHIVE);
    expect(world.dialogOf(MENTOR_TG)?.path).toBe(ANCHOR);
    expect(await statusOf(world, DONE_STREAM)).toBe('completed');
  });
});

describe('E2E: /link после входа по старому коду', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-bridge-link-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('карточка по старой кнопке — /link даёт ссылку, у другого человека та же карточка', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await tapOld(
      world,
      GUEST_TG,
      `stream:view-stream:view:${STREAM}`,
    ));
    expect(BRIDGE_PATHS).toContain(world.dialogOf(GUEST_TG)?.path ?? '');

    await guest.say('/link');
    const code = linkCodeOf(guest.last().text);
    expect(code).toHaveLength(22);
    const candidate = world.person(CANDIDATE_TG);
    await candidate.say(`/start ${code}`);

    expect(candidate.last().text).toContain(STREAM_TITLE);
    expect(labelsOfLast(candidate)).toContain('💬 Отзывы');
  });
});

describe('E2E: старая сессия с ожиданием кодового слова (stream/view-stream)', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-bridge-input-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Ожидающий ввод слова, оставшийся в сессии с прошлой жизни бота. */
  const waitingInput = (seq: number) => ({
    path: 'stream/view-stream',
    seq,
    input: { context: { streamId: KEYED_STREAM, attempts: 0 } },
  });

  /** Файлы `dbDir` мира без данных потока (`streams/` и `streams.json`) — там слово хранит сам поток. */
  async function filesOutsideStreams(): Promise<
    readonly { readonly name: string; readonly text: string }[]
  > {
    const found: { name: string; text: string }[] = [];
    for (const name of await readdir(world.dbDir, { recursive: true })) {
      if (
        name === 'streams' ||
        name === 'streams.json' ||
        name.startsWith('streams/')
      ) {
        continue;
      }
      const file = path.join(world.dbDir, name);
      if (!(await stat(file)).isFile()) continue;
      found.push({ name, text: await readFile(file, 'utf8') });
    }
    return found;
  }

  test('слово сообщением при ожидающем вводе старой сессии — «работаю с кнопками», запись не создана, слова нет ни в файлах, ни в логе', async () => {
    await world.saveSession(GUEST_TG, { dialog: waitingInput(4) });
    world = await world.restart();
    const guest = world.person(GUEST_TG);

    await guest.say(KEY);

    await waitUntil(() =>
      guest.lines().some((line) => line.text === BUTTONS_ONLY),
    );
    expect(guest.last().text).toBe(BUTTONS_ONLY);
    expect(await studentOf(world, GUEST_TG)).toBeUndefined();
    const files = await filesOutsideStreams();
    expect(
      files.filter((file) => file.text.includes(KEY)).map((file) => file.name),
    ).toEqual([]);
    expect(JSON.stringify(world.logger.records)).not.toContain(KEY);
  });

  /** Сессия прошлой жизни бота на пути сторис, которых больше нет. */
  const leftoverDialog = (oldPath: string) => ({ path: oldPath, seq: 4 });

  test.each(['stream/view-stream', 'mentor/view-stream-mentor'])(
    'текст в старой сессии %s без ожидания ввода — «работаю с кнопками», слово не в логе',
    async (oldPath) => {
      await world.saveSession(GUEST_TG, { dialog: leftoverDialog(oldPath) });
      world = await world.restart();
      const guest = world.person(GUEST_TG);

      await guest.say(KEY);

      await waitUntil(() =>
        guest.lines().some((line) => line.text === BUTTONS_ONLY),
      );
      expect(guest.last().text).toBe(BUTTONS_ONLY);
      expect(JSON.stringify(world.logger.records)).not.toContain(KEY);
    },
  );

  test('нажатие старой кнопки снимает ожидание: путь — якорь, ввода нет; следующий текст — беседе, слово принято', async () => {
    const button = {
      text: 'Записаться',
      code: `stream:view-stream:enroll:${KEYED_STREAM}`,
    };
    const planted = await world.plantLegacyScreen(
      GUEST_TG,
      { path: 'stream/view-stream', seq: 4 },
      button,
    );
    await world.saveSession(GUEST_TG, {
      dialog: waitingInput(4),
      screen: {
        messageId: planted.line.message_id,
        ownerSeq: 4,
        text: planted.line.text,
        keyboard: { rows: [[button]], isMultiple: false },
      },
    });
    world = await world.restart();
    const guest = world.person(GUEST_TG);

    await guest.tap(planted.data, planted.line.message_id);

    expect(guest.last().text.toLowerCase()).toContain('кодовое слово');
    const dialog = world.dialogOf(GUEST_TG);
    expect(dialog?.path).toBe(ANCHOR);
    expect(dialog?.input).toBeUndefined();

    await guest.say(KEY);

    expect(guest.last().text).toContain(ENROLLED);
    expect(guest.lines().some((line) => line.text === BUTTONS_ONLY)).toBe(
      false,
    );
    expect(await studentOf(world, GUEST_TG)).toMatchObject({
      streamId: KEYED_STREAM,
    });
  });
});
