import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  GetStudentProgressUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import { BRIDGE_PATHS } from '../../src/bridge/bridge.const';
import { type BridgePerson, BridgeWorld } from '../helpers/bridge-world';

// Мост-контроллер `learning`: кнопки старого механизма из прошлых сообщений
// учёбы (`learning:<сторис>:…`) ведут на экран беседы и ничего не исполняют.
// Экраны, права и тексты проверены в `frontend/learning`; здесь — таблица
// кодов («код → результат»), неисполнение «✅ Выполнено», уход без исполнения,
// `/link`. Каждый тест: сообщение прошлой жизни бота → перезапуск → нажатие.

const GUEST_TG = 1001; // «Гость» — записей нет
const ANDREY_TG = 1003; // «Андрей» — учится в потоке 2
const MENTOR_TG = 1004; // «Алексей» — ментор потоков мира
const MARINA_TG = 1007; // «Марина» — итог «пройден», живой записи нет

/** «JS Core — Поток 2»: идёт обучение, в нём учится Андрей. */
const STREAM = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
const STREAM_TITLE = 'JS Core — Поток 2';
/** Запись Андрея в потоке 2. */
const ANDREY_STUDENT = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0';
/** Валидный uuid, которого в мире нет: шаг, урок. */
const ANY_UUID = 'ffffffff-ffff-4fff-8fff-ffffffffffff';

const ANCHOR = 'learning/bridge';
const CONTINUE = '▶️ Продолжить занятие';
const START = '▶️ Начать занятие';
const TO_CURRENT = '▶️ К текущему шагу';
const STREAMS = '📚 Потоки';
const DROP = '🚪 Покинуть учёбу';
const NOT_ENROLLED = 'Вы не записаны ни на один поток';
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
  dialogPath = 'learning/hub',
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

describe('E2E: старые кнопки учёбы → экраны беседы (таблица кодов)', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('learning-bridge-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('learning:hub:my-study (Андрей) — хаб его живой записи; путь старой сессии — якорь learning/bridge', async () => {
    let andrey: BridgePerson;
    ({ world, person: andrey } = await tapOld(
      world,
      ANDREY_TG,
      'learning:hub:my-study',
    ));

    expect(andrey.last().text).toContain(STREAM_TITLE);
    expect(
      labelsOfLast(andrey).some((l) => l === CONTINUE || l === START),
    ).toBe(true);
    expect(world.dialogOf(ANDREY_TG)?.path).toBe(ANCHOR);
    expect(BRIDGE_PATHS).toContain(ANCHOR);
  });

  test('learning:hub:my-study (Гость) — хаб «не записан» с «📚 Потоки»', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await tapOld(
      world,
      GUEST_TG,
      'learning:hub:my-study',
    ));

    expect(guest.last().text).toContain(NOT_ENROLLED);
    expect(labelsOfLast(guest)).toContain(STREAMS);
  });

  test('learning:step-view:complete:<поток>:<шаг> — хаб потока 2, шаг не отмечен', async () => {
    const before = await recordOf(world, ANDREY_STUDENT);

    let andrey: BridgePerson;
    ({ world, person: andrey } = await tapOld(
      world,
      ANDREY_TG,
      `learning:step-view:complete:${STREAM}:${ANY_UUID}`,
      'learning/step-view',
    ));

    expect(andrey.last().text).toContain(STREAM_TITLE);
    expect(world.dialogOf(ANDREY_TG)?.path).toBe(ANCHOR);
    expect(await recordOf(world, ANDREY_STUDENT)).toEqual(before);
  });

  test('learning:nav-tree:my-study:lessons — верх программы потока 2 с «▶️ К текущему шагу»', async () => {
    let andrey: BridgePerson;
    ({ world, person: andrey } = await tapOld(
      world,
      ANDREY_TG,
      'learning:nav-tree:my-study:lessons',
      'learning/nav-tree',
    ));

    expect(andrey.last().text).toContain('Программа модуля');
    expect(
      labelsOfLast(andrey).some((label) => label.startsWith('1. Введение')),
    ).toBe(true);
    expect(labelsOfLast(andrey)).toContain(TO_CURRENT);
  });

  test('learning:progress:progress:<поток> (Андрей) — «Мой прогресс» его записи в потоке: общий экран по записи', async () => {
    let andrey: BridgePerson;
    ({ world, person: andrey } = await tapOld(
      world,
      ANDREY_TG,
      `learning:progress:progress:${STREAM}`,
      'learning/progress',
    ));

    expect(andrey.last().text).toContain('📊 Мой прогресс');
    expect(andrey.last().text).toContain('Прогресс по модулю');
    expect(world.dialogOf(ANDREY_TG)?.path).toBe(ANCHOR);
  });

  test('learning:progress:progress:<поток> (Гость) — записи в потоке нет: хаб «не записан», а не отказ экрана; чужой прогресс по коду не открывается', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await tapOld(
      world,
      GUEST_TG,
      `learning:progress:progress:${STREAM}`,
      'learning/progress',
    ));

    expect(guest.last().text).toContain(NOT_ENROLLED);
    expect(guest.last().text).not.toContain('Прогресс по модулю');
    expect(labelsOfLast(guest)).toContain(STREAMS);
  });

  test('learning:progress:progress:<поток> (Марина, итог «пройден») — прогресс её закрытой записи виден', async () => {
    let marina: BridgePerson;
    ({ world, person: marina } = await tapOld(
      world,
      MARINA_TG,
      `learning:progress:progress:${STREAM}`,
      'learning/progress',
    ));

    expect(marina.last().text).toContain('📊 Мой прогресс');
    expect(marina.last().text).toContain('Прогресс по модулю');
  });

  test('learning:progress:progress:<поток> (Марина, записи в этом потоке нет) — хаб её учёбы, а не прогресс чужой записи', async () => {
    let marina: BridgePerson;
    ({ world, person: marina } = await tapOld(
      world,
      MARINA_TG,
      `learning:progress:progress:${ANY_UUID}`,
      'learning/progress',
    ));

    expect(marina.last().text).toContain('Модуль пройден');
    expect(marina.last().text).not.toContain('Прогресс по модулю');
  });

  for (const code of [
    'learning:hub:my-study:leave-confirm',
    'learning:hub:my-study:leave',
  ]) {
    test(`${code} (Андрей) — карточка потока 2 с «🚪 Покинуть учёбу», запись не снята`, async () => {
      let andrey: BridgePerson;
      ({ world, person: andrey } = await tapOld(world, ANDREY_TG, code));

      expect(andrey.last().text).toContain(STREAM_TITLE);
      expect(labelsOfLast(andrey)).toContain(DROP);
      expect((await recordOf(world, ANDREY_STUDENT)).status).toBe('active');
    });

    test(`${code} (Марина, живой записи нет) — хаб`, async () => {
      let marina: BridgePerson;
      ({ world, person: marina } = await tapOld(world, MARINA_TG, code));

      expect(marina.last().text).toContain('Модуль пройден');
      expect(labelsOfLast(marina)).not.toContain(DROP);
    });
  }
});

describe('E2E: /link после входа по старому коду учёбы', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('learning-bridge-link-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('хаб по старой кнопке — /link даёт ссылку (22 знака); у Марины по ней открывается её хаб', async () => {
    let andrey: BridgePerson;
    ({ world, person: andrey } = await tapOld(
      world,
      ANDREY_TG,
      'learning:hub:my-study',
    ));

    await andrey.say('/link');
    const code = linkCodeOf(andrey.last().text);
    expect(code).toHaveLength(22);
    const marina = world.person(MARINA_TG);
    await marina.say(`/start ${code}`);

    expect(marina.last().text).toContain('Модуль пройден');
  });

  test('/link на старой сессии learning/hub до нажатия — заметка школы со словом «учёбы»', async () => {
    const planted = await world.plantLegacyScreen(
      ANDREY_TG,
      { path: 'learning/hub', seq: 4 },
      { text: 'Кнопка из прошлого', code: 'learning:hub:my-study' },
    );
    expect(planted.data).toBeTruthy();
    world = await world.restart();
    const andrey = world.person(ANDREY_TG);

    await andrey.say('/link');

    expect(andrey.last().text).toContain('учёбы');
    expect(andrey.last().text).not.toContain(LINK_PREFIX);
  });
});
