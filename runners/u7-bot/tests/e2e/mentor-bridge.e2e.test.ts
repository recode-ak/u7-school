import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  GetStudentProgressUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import { MentorStreamsScreenDef, StreamStudentsScreenDef } from '@u7-scl/ui';
import { expectOk, testTrace } from 'dmg-core/testing';
import { type BridgePerson, BridgeWorld } from '../helpers/bridge-world';

// Мост-контроллер `mentor`: кнопки старого механизма из прошлых сообщений
// менторинга (`mentor:<сторис>:…`) ведут на экран беседы и ничего не
// исполняют. Экраны, права и тексты проверены в `frontend/mentoring` и
// `frontend/streams`; таблица «код → экран» — в юните моста; здесь — по
// представителю на экран (маркер экрана и путь старой сессии), неисполнение
// итога и снятия студента, сессии со старыми путями `mentor/*`, кнопка меню
// «🛠️ Менторинг» по ролям и `/link`. Карточка, программа и детали потока по
// кодам `mentor:view-stream-mentor:*` и `mentor:activate-stream:*` проверены в
// `stream-lifecycle.e2e.test.ts` и `streams-bridge.e2e.test.ts`. Каждый тест:
// сообщение прошлой жизни бота → перезапуск → нажатие.

const GUEST_TG = 1001; // «Гость» — не ментор
const ANDREY_TG = 1003; // «Андрей» — студент потока 2
const MENTOR_TG = 1004; // «Алексей» — ментор потоков мира
const ORGANIZER_TG = 1099; // «Ольга» — организатор школы

/** «JS Core — Поток 2»: идёт обучение, в нём учится Андрей. */
const STREAM = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
const STREAM_TITLE = 'JS Core — Поток 2';
/** Запись Андрея в потоке 2. */
const ANDREY_STUDENT = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0';

const ANCHOR = 'mentor/bridge';
const MENTORING = '🛠️ Менторинг';
const MY_STREAMS = MentorStreamsScreenDef.label;
const STUDENTS = StreamStudentsScreenDef.label;
const NO_STREAMS = 'Потоков, которые ты ведёшь, пока нет';
const BUTTONS_ONLY_NOTE = 'Ссылку можно получить только';
const LINK_PREFIX = 'start=';

/** Подписи кнопок последнего сообщения человека. */
const labelsOfLast = (person: BridgePerson) =>
  person
    .last()
    .keyboard.flat()
    .map((button) => button.text);

/**
 * Прошлая кнопка `code` (путь старой сессии — `dialogPath`), нажатая после
 * перезапуска бота: так её видит человек, нажавший кнопку из истории чата.
 */
async function tapOld(
  world: BridgeWorld,
  tg: number,
  code: string,
  dialogPath: string,
): Promise<{ readonly world: BridgeWorld; readonly person: BridgePerson }> {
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

describe('E2E: старые кнопки менторинга → экраны беседы', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('mentor-bridge-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test.each([
    ['mentor:submenu:start', 'mentor/submenu', 'набор и идущие'],
    ['mentor:my-streams:list', 'mentor/my-streams', 'набор и идущие'],
    ['mentor:my-streams:list:completed:1', 'mentor/my-streams', 'завершённые'],
    ['mentor:my-streams:list:archived:1', 'mentor/my-streams', 'в архиве'],
    [
      'mentor:my-streams:list:completed:1:archived:1',
      'mentor/my-streams',
      'все',
    ],
  ])(
    '%s (Алексей, сессия %s) — «Мои потоки» с фильтром «%s»; путь сессии — якорь',
    async (code, dialogPath, filter) => {
      let mentor: BridgePerson;
      ({ world, person: mentor } = await tapOld(
        world,
        MENTOR_TG,
        code,
        dialogPath,
      ));

      expect(mentor.last().text).toContain(MY_STREAMS);
      expect(mentor.last().text).toContain(`Показаны: ${filter}`);
      expect(world.dialogOf(MENTOR_TG)?.path).toBe(ANCHOR);
    },
  );

  test('неизвестный код — «Мои потоки», экран потока не открывается', async () => {
    let mentor: BridgePerson;
    ({ world, person: mentor } = await tapOld(
      world,
      MENTOR_TG,
      'mentor:ничего:не:значит',
      'mentor/monitor',
    ));

    expect(mentor.last().text).toContain(MY_STREAMS);
    expect(world.dialogOf(MENTOR_TG)?.path).toBe(ANCHOR);
  });

  test('кнопка подменю у не-ментора (Гость) — пустые «Мои потоки»', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await tapOld(
      world,
      GUEST_TG,
      'mentor:submenu:start',
      'mentor/submenu',
    ));

    expect(guest.last().text).toContain(MY_STREAMS);
    expect(guest.last().text).toContain(NO_STREAMS);
    expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
  });

  test('студенты потока — «Студенты» потока 2; путь сессии — якорь', async () => {
    let mentor: BridgePerson;
    ({ world, person: mentor } = await tapOld(
      world,
      MENTOR_TG,
      `mentor:monitor:students:${STREAM}`,
      'mentor/monitor',
    ));

    expect(mentor.last().text).toContain(STUDENTS);
    expect(mentor.last().text).toContain(STREAM_TITLE);
    expect(world.dialogOf(MENTOR_TG)?.path).toBe(ANCHOR);
  });

  test.each([
    `mentor:monitor:complete-confirm-confirm:${ANDREY_STUDENT}:advanced`,
    `mentor:monitor:mark-abandoned-confirm:${ANDREY_STUDENT}`,
  ])(
    '%s — только прогресс Андрея: итог и снятие не исполнены, студенту ничего не пришло',
    async (code) => {
      const before = await recordOf(world, ANDREY_STUDENT);
      let mentor: BridgePerson;
      ({ world, person: mentor } = await tapOld(
        world,
        MENTOR_TG,
        code,
        'mentor/monitor',
      ));

      expect(mentor.last().text).toContain('Андрей');
      expect(world.dialogOf(MENTOR_TG)?.path).toBe(ANCHOR);
      expect(await recordOf(world, ANDREY_STUDENT)).toEqual(before);
      expect(world.person(ANDREY_TG).lines()).toEqual([]);
    },
  );
});

describe('E2E: сессия со старым путём mentor/* не падает', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('mentor-bridge-session-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  const OLD_PATHS = ['mentor/monitor', 'mentor/my-streams'];

  /** Сессия прошлой жизни бота на пути сторис, которых больше нет; процесс перезапущен. */
  const withOldSession = async (oldPath: string) => {
    await world.saveSession(MENTOR_TG, { dialog: { path: oldPath, seq: 4 } });
    world = await world.restart();
    return world.person(MENTOR_TG);
  };

  test.each(OLD_PATHS)(
    '/start в сессии %s — главное меню с кнопкой «🛠️ Менторинг»',
    async (oldPath) => {
      const mentor = await withOldSession(oldPath);

      await mentor.say('/start');

      expect(labelsOfLast(mentor)).toContain(MENTORING);
    },
  );

  test.each(OLD_PATHS)(
    '/cancel в сессии %s — короткое главное меню с кнопкой «🛠️ Менторинг»',
    async (oldPath) => {
      const mentor = await withOldSession(oldPath);

      await mentor.say('/cancel');

      expect(mentor.last().text).toContain('Главное меню');
      expect(labelsOfLast(mentor)).toContain(MENTORING);
    },
  );

  test.each(OLD_PATHS)(
    '/help в сессии %s — справка, в ней «Менторинг»',
    async (oldPath) => {
      const mentor = await withOldSession(oldPath);

      await mentor.say('/help');

      expect(mentor.last().text).toContain('Менторинг');
    },
  );

  test('/link на сессии mentor/monitor до нажатия — заметка школы, а не ссылка', async () => {
    const mentor = await withOldSession('mentor/monitor');

    await mentor.say('/link');

    expect(mentor.last().text).toContain(BUTTONS_ONLY_NOTE);
    expect(mentor.last().text).not.toContain(LINK_PREFIX);
  });
});

describe('E2E: кнопка меню «🛠️ Менторинг» по ролям', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('mentor-bridge-menu-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('Алексей (ментор школы): кнопка есть, нажатие открывает «Мои потоки»; путь сессии — якорь', async () => {
    const mentor = world.person(MENTOR_TG);
    await mentor.say('/start');

    expect(labelsOfLast(mentor)).toContain(MENTORING);
    await mentor.press(MENTORING);

    expect(mentor.last().text).toContain(MY_STREAMS);
    expect(world.dialogOf(MENTOR_TG)?.path).toBe(ANCHOR);
  });

  test('Ольга (организатор): кнопки нет', async () => {
    const organizer = world.person(ORGANIZER_TG);

    await organizer.say('/start');

    expect(labelsOfLast(organizer)).not.toContain(MENTORING);
  });
});
