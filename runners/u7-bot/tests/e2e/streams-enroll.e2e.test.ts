import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import {
  CreateStreamUcDef,
  GetStudentByUserUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import {
  CreateCourseWishUcDef,
  WishModuleDef,
} from '@u7-scl/domain/wish/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import { BRIDGE_PATHS } from '../../src/bridge/bridge.const';
import {
  OPEN_SCHOOL_BOT_CONVERSATIONS,
  OPEN_SCHOOL_BOT_LINKS,
} from '../../src/ui/open-school-bot.const';
import { type BridgePerson, BridgeWorld } from '../helpers/bridge-world';
import type { TestClock } from '../helpers/test-clock';
import { waitUntil } from '../helpers/wait-until';

// Запись на поток и уход из него на мосте перехода:
// «📝 Записаться» карточки и приглашения ведёт на экран записи беседы, слово
// набирают сообщением, «Покинуть учёбу» — с подтверждением и прощанием.
// Сценарии экранов (тексты отказов, доступность) проверены в `frontend/streams`,
// счёт неверных слов — в домене; здесь — переходы между механизмами, лимит
// попыток сквозь настоящий домен и часы, якорь текста и страж секрета:
// кодовое слово нигде вне данных потока не остаётся.

const GUEST_TG = 1001; // «Гость» — записывается
const CANDIDATE_TG = 1002; // «Кандидат» — открывает ссылку и приглашение
const ANDREY_TG = 1003; // «Андрей» — студент потока 2
const MENTOR_TG = 1004; // «Алексей» — ментор всех потоков мира

/** «JS Core — Поток 1»: набор, кодового слова нет, группа задана. */
const PLAIN_ROW = '🟡 JS Core — Поток 1';
const PLAIN_TITLE = 'JS Core — Поток 1';
const PLAIN_STREAM = 'e0e0e0e0-e0e0-e0e0-e0e0-e0e0e0e0e0e0';
const GROUP_LINK = 'https://t.me/+test_enrollment_group';
/** «JS Core — Поток 5»: набор, слово `secret123`. */
const KEYED_ROW = '🟡 JS Core — Поток 5';
const KEYED_TITLE = 'JS Core — Поток 5';
const KEYED_STREAM = 'e4e4e4e4-e4e4-e4e4-e4e4-e4e4e4e4e4e4';
const KEY = 'secret123';
/** «JS Core — Поток 2»: идёт обучение, в нём учится Андрей. */
const ACTIVE_ROW = '🔵 JS Core — Поток 2';
const ACTIVE_TITLE = 'JS Core — Поток 2';

const ENROLL = '📝 Записаться';
const DROP = '🚪 Покинуть учёбу';
const TO_STREAM = 'К потоку';
const MAIN_MENU = '↩️ Главное меню';
const ENROLLED = 'Запись на поток прошла!';
const GROUP_BUTTON = '👥 Войти в группу';
const GROUP_NOTE =
  'Заявку в группу студентов бот одобрит сам — ждать не придётся.';
/** Ссылка школы на группу студентов: её задаёт сборка мира (`studentGroup.inviteUrl`). */
const SCHOOL_INVITE = TEST_SCHOOL.studentGroup.inviteUrl;
const MINUTE = 60 * 1000;
const LOCK_NOTE = 'Попробуй снова после';
/** Ответ на слово текстом в блокировке — причина отключения `enterKey` (без времени). */
const LOCK_REASON = 'Слишком много неверных слов — запись закрыта на 15 минут.';
const MENTOR_REFUSAL =
  'Вы ведёте этот поток — записаться в него студентом нельзя';
const INVITE_LINK = 'Приглашение на поток';
const LINK_PREFIX = 'start=';

/** Подписи кнопок последнего сообщения человека. */
const labelsOfLast = (person: BridgePerson) =>
  person
    .last()
    .keyboard.flat()
    .map((button) => button.text);

/** Адрес кнопки-ссылки `label` последнего сообщения человека; кнопки-ссылки нет — `undefined`. */
const urlOf = (person: BridgePerson, label: string): string | undefined => {
  const button = person
    .last()
    .keyboard.flat()
    .find((b) => b.text === label && 'url' in b);
  return button !== undefined && 'url' in button ? button.url : undefined;
};

/** Код ссылки из текста заметки `/link`: Telegram мог экранировать знаки. */
function linkCodeOf(text: string): string {
  const raw = text.split(LINK_PREFIX)[1] ?? '';
  return raw.replaceAll('\\', '').split(/\s/)[0] ?? '';
}

/** `/start` → «🏫 Школа» → «📚 Потоки» → карточка потока по строке каталога. */
async function openCard(person: BridgePerson, row: string): Promise<void> {
  await person.say('/start');
  await person.press('🏫 Школа');
  await person.press('📚 Потоки');
  await person.press(row);
}

/** Карточка потока → «📝 Записаться» → экран записи беседы. */
async function openEnroll(person: BridgePerson, row: string): Promise<void> {
  await openCard(person, row);
  await person.press(ENROLL);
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

describe('E2E: запись на поток (экран беседы)', () => {
  let world: BridgeWorld;
  let guest: BridgePerson;

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-enroll-e2e');
    guest = world.person(GUEST_TG);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('1. поток без слова: «Записаться» карточки — экран записи с «Записаться»; ещё раз — «Вы записаны» с датой и кнопкой-ссылкой «Войти в группу» на ссылку школы (t.me потока в тексте нет), студент enrolled; «Главное меню» — меню беседы', async () => {
    await openCard(guest, PLAIN_ROW);
    expect(urlOf(guest, GROUP_BUTTON)).toBeUndefined();

    await guest.press(ENROLL);

    expect(world.dialogOf(GUEST_TG)?.path).toBe('school/bridge');
    expect(labelsOfLast(guest)).toContain(ENROLL);
    expect(labelsOfLast(guest)).toContain(TO_STREAM);
    expect(urlOf(guest, GROUP_BUTTON)).toBeUndefined();
    expect(await studentOf(world, GUEST_TG)).toBeUndefined();

    await guest.press(ENROLL);

    const done = guest.last().text;
    expect(done).toContain(ENROLLED);
    expect(done).toContain(PLAIN_TITLE);
    expect(done).toContain('Обучение начнётся:');
    expect(done).toContain(GROUP_NOTE);
    expect(urlOf(guest, GROUP_BUTTON)).toBe(SCHOOL_INVITE);
    expect(done).not.toContain('t.me');
    expect(done).not.toContain(GROUP_LINK);
    expect(labelsOfLast(guest)).toEqual(
      expect.arrayContaining([TO_STREAM, MAIN_MENU]),
    );
    expect(await studentOf(world, GUEST_TG)).toMatchObject({
      streamId: PLAIN_STREAM,
      status: 'enrolled',
    });

    await guest.press(MAIN_MENU);

    expect(guest.last().text).toContain(
      'Здесь — школа, курсы и учёба. Выбери раздел.',
    );
    expect(world.dialogOf(GUEST_TG)?.path).toBe('school/bridge');
  });

  test('1а. «Вы записаны» → «🎓 Моя учёба»: хаб с новой записью, заметка выхода «Открываю твою учёбу.»', async () => {
    await openCard(guest, PLAIN_ROW);
    await guest.press(ENROLL);
    await guest.press(ENROLL);
    expect(guest.last().text).toContain(ENROLLED);

    await guest.press('🎓 Моя учёба');

    expect(guest.last().text).toContain('Моя учёба');
    expect(guest.last().text).toContain(PLAIN_TITLE);
    expect(
      guest.lines().some((l) => l.text.includes('Открываю твою учёбу.')),
    ).toBe(true);
  });

  test('2. поток со словом: экран просит слово; верное слово сообщением — «Вы записаны», студент в этом потоке', async () => {
    await openEnroll(guest, KEYED_ROW);

    expect(guest.last().text.toLowerCase()).toContain('кодовое слово');
    expect(labelsOfLast(guest)).not.toContain(ENROLL);
    expect(world.dialogOf(GUEST_TG)?.path).toBe('school/bridge');

    await guest.say(KEY);

    expect(guest.last().text).toContain(ENROLLED);
    expect(guest.last().text).toContain(KEYED_TITLE);
    expect(await studentOf(world, GUEST_TG)).toMatchObject({
      streamId: KEYED_STREAM,
    });
  });

  test('4. ментор открывает экран записи своего потока по ссылке: «Записаться» — отказ на экране, студента нет', async () => {
    await openEnroll(guest, PLAIN_ROW);
    await guest.say('/link');
    const code = linkCodeOf(guest.last().text);
    expect(code).toHaveLength(22);
    const mentor = world.person(MENTOR_TG);

    await mentor.say(`/start ${code}`);
    expect(labelsOfLast(mentor)).toContain(ENROLL);
    await mentor.press(ENROLL);

    expect(mentor.last().text).toContain(MENTOR_REFUSAL);
    expect(await studentOf(world, MENTOR_TG)).toBeUndefined();
  });

  test('5. «Покинуть учёбу»: подтверждение, «Да» — прощание, студент abandoned, ментору уведомление `studentLeft`', async () => {
    const andrey = world.person(ANDREY_TG);
    await openCard(andrey, ACTIVE_ROW);
    expect(labelsOfLast(andrey)).toContain(DROP);
    expect(labelsOfLast(andrey)).not.toContain(ENROLL);

    await andrey.press(DROP);

    expect(andrey.last().text).toContain('Покинуть учёбу?');
    expect(labelsOfLast(andrey)).toEqual(expect.arrayContaining(['Да', 'Нет']));
    expect(await studentOf(world, ANDREY_TG)).toMatchObject({
      status: 'active',
    });

    await andrey.press('Да');

    expect(andrey.last().text).toContain('Ты покинул учёбу');
    expect(labelsOfLast(andrey)).toEqual(
      expect.arrayContaining([TO_STREAM, MAIN_MENU]),
    );
    expect(await studentOf(world, ANDREY_TG)).toMatchObject({
      status: 'abandoned',
    });
    const mentor = world.person(MENTOR_TG);
    await waitUntil(() =>
      mentor.lines().some((line) => line.text.includes('покинул учёбу')),
    );
    const notice = mentor
      .lines()
      .find((line) => line.text.includes('покинул учёбу'));
    expect(notice?.text).toContain(ACTIVE_TITLE);
  });

  test('5а. «Нет» на подтверждении — карточка как была, запись жива', async () => {
    const andrey = world.person(ANDREY_TG);
    await openCard(andrey, ACTIVE_ROW);
    await andrey.press(DROP);

    await andrey.press('Нет');

    expect(labelsOfLast(andrey)).toContain(DROP);
    expect(await studentOf(world, ANDREY_TG)).toMatchObject({
      status: 'active',
    });
  });
});

describe('E2E: приглашение → запись', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-enroll-invite-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('6. «Приглашение на поток» → «Записаться» — экран записи беседы; ещё раз — «Вы записаны», студент создан', async () => {
    const wisher = world.person(CANDIDATE_TG);
    const mentor = await world.app.userByTelegramId(MENTOR_TG);
    const candidate = await world.app.userByTelegramId(CANDIDATE_TG);
    expectOk(
      await world.app.apiApp.dispatch(
        WishModuleDef,
        CreateCourseWishUcDef.command({
          courseId: 'fafafafa-baba-4aba-8aba-babababababa',
        }),
        candidate,
        testTrace(),
      ),
    );
    expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        CreateStreamUcDef.command({
          title: 'Основы JS — Поток осени',
          description: 'Набор на первый модуль',
          moduleId: 'a0a0a0a0-a0a0-a0a0-a0a0-a0a0a0a0a0a0',
          startDate: Date.UTC(2099, 0, 1, 14),
        }),
        mentor,
        testTrace(),
      ),
    );
    await waitUntil(() => wisher.lines().length > 0);
    await wisher.press(INVITE_LINK);

    await wisher.press(ENROLL);

    expect(BRIDGE_PATHS).toContain(world.dialogOf(CANDIDATE_TG)?.path ?? '');
    expect(wisher.last().text).not.toContain(ENROLLED);
    expect(labelsOfLast(wisher)).toContain(TO_STREAM);
    expect(await studentOf(world, CANDIDATE_TG)).toBeUndefined();

    await wisher.press(ENROLL);

    expect(wisher.last().text).toContain(ENROLLED);
    expect(wisher.last().text).toContain('Основы JS — Поток осени');
    expect(await studentOf(world, CANDIDATE_TG)).toMatchObject({
      status: 'enrolled',
    });
  });
});

function clockOf(world: BridgeWorld): TestClock {
  const { clock } = world.app;
  if (clock === undefined) throw new Error('у мира нет часов');
  return clock;
}

describe('E2E: лимит попыток кодового слова', () => {
  let world: BridgeWorld;
  let guest: BridgePerson;

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-enroll-limit-e2e', { clock: {} });
    guest = world.person(GUEST_TG);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('3. три неверных слова — «Осталось попыток» 2, 1, затем блокировка «Попробуй снова после ЧЧ:ММ» и «К потоку»; верное слово в блокировке не принято', async () => {
    await openEnroll(guest, KEYED_ROW);

    await guest.say('wrong-1');
    expect(guest.last().text).toContain('Осталось попыток: 2');
    await guest.say('wrong-2');
    expect(guest.last().text).toContain('Осталось попыток: 1');
    await guest.say('wrong-3');

    expect(guest.last().text).toContain(LOCK_NOTE);
    expect(guest.last().text).toMatch(/после \d{2}:\d{2}/);
    expect(labelsOfLast(guest)).toContain(TO_STREAM);

    await guest.say(KEY);

    expect(guest.last().text).toContain(LOCK_REASON);
    expect(await studentOf(world, GUEST_TG)).toBeUndefined();
  });

  test('3а. «К потоку» → «Записаться» блокировку не снимает (поведение «заново» отменено): экран прежний, верное слово не принято', async () => {
    await openEnroll(guest, KEYED_ROW);
    for (const word of ['wrong-1', 'wrong-2', 'wrong-3']) await guest.say(word);

    await guest.press(TO_STREAM);
    expect(guest.last().text).toContain(KEYED_TITLE);
    await guest.press(ENROLL);

    expect(guest.last().text).toContain(LOCK_NOTE);
    expect(guest.last().text).not.toContain('Осталось попыток');
    await guest.say(KEY);
    expect(guest.last().text).toContain(LOCK_REASON);
    expect(await studentOf(world, GUEST_TG)).toBeUndefined();
  });

  test('3б. за минуту до конца блокировки — ещё закрыто; через 15 минут экран снова просит слово, верное слово записывает', async () => {
    await openEnroll(guest, KEYED_ROW);
    for (const word of ['wrong-1', 'wrong-2', 'wrong-3']) await guest.say(word);

    clockOf(world).advance(14 * MINUTE);
    await guest.press(TO_STREAM);
    await guest.press(ENROLL);
    expect(guest.last().text).toContain(LOCK_NOTE);

    clockOf(world).advance(MINUTE);
    await guest.press(TO_STREAM);
    await guest.press(ENROLL);

    expect(guest.last().text.toLowerCase()).toContain('кодовое слово');
    expect(guest.last().text).not.toContain(LOCK_NOTE);
    await guest.say(KEY);

    expect(guest.last().text).toContain(ENROLLED);
    expect(await studentOf(world, GUEST_TG)).toMatchObject({
      streamId: KEYED_STREAM,
    });
  });
});

describe('E2E: якорь текста — слово идёт беседе', () => {
  let world: BridgeWorld;

  afterEach(async () => {
    await world.cleanup();
  });

  test('7. при вводе старой сессии (ожидание слова старой записи) ссылка на экран записи снимает его: слово — беседе, ввод старого снят', async () => {
    world = await BridgeWorld.create('streams-enroll-hold-e2e');
    const other = world.person(CANDIDATE_TG);
    await openEnroll(other, KEYED_ROW);
    await other.say('/link');
    const code = linkCodeOf(other.last().text);
    await world.saveSession(GUEST_TG, {
      dialog: {
        path: 'stream/view-stream',
        seq: 4,
        input: { context: { streamId: KEYED_STREAM } },
      },
    });
    world = await world.restart();
    const guest = world.person(GUEST_TG);

    await guest.say(`/start ${code}`);
    await guest.say(KEY);

    expect(guest.last().text).toContain(ENROLLED);
    expect(await studentOf(world, GUEST_TG)).toMatchObject({
      streamId: KEYED_STREAM,
    });
    const dialog = world.dialogOf(GUEST_TG);
    expect(BRIDGE_PATHS).toContain(dialog?.path ?? '');
    expect(dialog?.input).toBeUndefined();
  });

  test('8. на экране записи /start — меню беседы; слово после этого — «Выбери вариант.», запись не создана', async () => {
    world = await BridgeWorld.create('streams-enroll-start-e2e');
    const guest = world.person(GUEST_TG);
    await openEnroll(guest, KEYED_ROW);

    await guest.say('/start');

    expect(guest.last().text).toContain(
      'Здесь — школа, курсы и учёба. Выбери раздел.',
    );
    expect(world.dialogOf(GUEST_TG)?.path).toBe('school/bridge');

    await guest.say(KEY);

    expect(guest.last().text).toBe('Выбери вариант.');
    expect(await studentOf(world, GUEST_TG)).toBeUndefined();
  });
});

describe('E2E: страж секрета — кодового слова нет вне данных потока', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-enroll-secret-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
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

  // oplog — `runners/assembly/tests/u7-app.oplog.test.ts`, replay — юнит `FileReplayStore`.
  test('9. после неверного слова, `/link`, верного слова и ещё одного `/link` — ни слова, ни неверного значения в беседах, ссылках, сессиях бота и логе', async () => {
    const guest = world.person(GUEST_TG);
    const WRONG = 'wrong-word-77';
    await openEnroll(guest, KEYED_ROW);
    await guest.say(WRONG);
    expect(guest.last().text).toContain('Осталось попыток: 2');
    await guest.say('/link');
    const first = linkCodeOf(guest.last().text);
    expect(first).toHaveLength(22);

    await guest.say(KEY);
    expect(guest.last().text).toContain(ENROLLED);
    await guest.say('/link');
    expect(linkCodeOf(guest.last().text)).toHaveLength(22);

    const files = await filesOutsideStreams();
    expect(
      files.some((file) => file.name.startsWith(OPEN_SCHOOL_BOT_CONVERSATIONS)),
    ).toBe(true);
    expect(
      files.some((file) => file.name.startsWith(OPEN_SCHOOL_BOT_LINKS)),
    ).toBe(true);
    for (const secret of [KEY, WRONG]) {
      expect(
        files.filter((file) => file.text.includes(secret)).map((f) => f.name),
      ).toEqual([]);
      expect(JSON.stringify(world.logger.records)).not.toContain(secret);
    }
    // Файл попыток лежит среди данных потоков, поэтому сверяем отдельно: в нём
    // пара, счёт и моменты, слов нет
    const attempts = await readFile(
      path.join(world.dbDir, 'streams', 'enrollment-attempts.json'),
      'utf8',
    );
    expect(attempts).not.toContain(WRONG);
    expect(attempts).not.toContain(KEY);
  });
});
