import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import {
  AnnounceTopicRemovalsJobDef,
  CompleteStreamUcDef,
  CreateStreamUcDef,
  RemoveStreamTopicsJobDef,
  SetNextPreferenceUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import type { BotChatLine } from 'dmg-ui/tg-bot/testing';
import { BridgeWorld } from '../helpers/bridge-world';
import { waitUntil } from '../helpers/wait-until';
import {
  CORE_EDUCATION_WORLD,
  type PersonDef,
  type StreamDef,
  type StudentDef,
  type WorldDefinition,
} from '../worlds';
import { deterministicUuid } from '../worlds/uuid';

// Тема потока в группе студентов: новый поток → тема с названием потока и
// приветствием (старт и место); завершение → тема переименована с «🏁 » в начале, в неё — одно
// сообщение без ссылок, личное предупреждение — только тем выпускникам, у кого
// не останется основания остаться, с темой и без неё; после срока Job
// удаляет тему и исключает этих выпускников, остаются выбравшие «дальше» или
// «повторить» и менторы; при удалении темы никому ничего не пишется; повторный
// прогон пуст. За двое суток до удаления Job напоминает тем же выпускникам
// один раз — с днём удаления и кнопкой «Что дальше?» (в сообщении «Поток
// завершён» кнопки нет, Д-4: итог и выбор — отдельное сообщение `studyOutcome`).
// Только свои темы: чужая (после смены группы) не тронута, привязка
// снимается без удаления и исключения. Ветки текстов и оснований — в тестах
// видов, DQS и UC; здесь — цепочка событие → тема → сообщения → Job → исключение.
// «Ничего не придёт» — по тишине `QUIET_MS`. Группа студентов — `TEST_SCHOOL`;
// тема потока мира создаётся в Bot API до теста: первая тема группы — номер 2.

const STUDENT_GROUP = TEST_SCHOOL.studentGroup.id;
/** Ссылка на тему, которую тест создаёт в группе первой: номера тем в `MemoryBotApi` идут с 2. */
const OWN_TOPIC = `${STUDENT_GROUP}:2`;
/** Тема другой группы — после смены группы окружения такие ссылки остаются в потоках. */
const FOREIGN_TOPIC = '-1009999999999:5';
const QUIET_MS = 200;

const MENTOR_TG = 1004; // «Алексей» — ментор потоков мира
const MENTOR2_TG = 1009; // «Виктор» — ментор школы, у него запись выпускника
const ADV_TG = 1041; // «Айгуль» — прошла модуль, выбора нет
const NOT_TG = 1042; // «Бауржан» — не прошёл модуль, выбора нет
const STAYER_TG = 1043; // «Диана» — прошла модуль, выбрала «дальше»
const BARE_TG = 1044; // «Фариза» — выпускница потока без темы
const FOREIGN_TG = 1045; // «Галия» — выпускница потока с чужой темой

const id = (prefix: string, key: string) =>
  deterministicUuid(`${prefix}:${key}`);
const STREAM_TOPIC = id('stream', 'stream-topic');
const STREAM_BARE = id('stream', 'stream-bare');
const STREAM_FOREIGN = id('stream', 'stream-foreign');

const TOPIC_TITLE = 'JS Core — Поток с темой';
/** Завершение на якоре мира (2026-09-23) + срок жизни темы школы, 7 дней. */
const REMOVAL_DAY = '30.09.2026';
/** Начало дня удаления по школе (Asia/Oral, UTC+5): 29.09 19:00 UTC. */
const REMOVAL_START = Date.UTC(2026, 8, 29, 19);
/** Окно напоминания открывается за двое суток до начала дня удаления. */
const ANNOUNCE_OPENS = REMOVAL_START - 2 * 24 * 60 * 60 * 1000;
/** Прогон напоминания — 09:00 по школе за два дня до удаления: 28.09 04:00 UTC. */
const ANNOUNCE_RUN = Date.UTC(2026, 8, 28, 4);

const WHAT_NEXT = '🤔 Что дальше?';
/** Строка «Поток завершён» про карточку: кнопки у сообщения нет (Д-4). */
const CARD_LINE =
  'Решить, что дальше, можно кнопкой «🤔 Что дальше?» на карточке потока.';
const WANTS_NEXT = '🎯 Хочу учиться дальше';
const WANTS_REPEAT = '🔁 Хочу повторить';
const MANUAL_TOPIC = 'Общий разговор';

const learner = (key: string, name: string, telegramId: number): PersonDef => ({
  key,
  name,
  telegramId,
  roles: ['GUEST'],
  registeredAt: 'T-90d',
});

const stream = (extra: Partial<StreamDef> & Pick<StreamDef, 'key' | 'uuid'>) =>
  ({
    title: TOPIC_TITLE,
    description: 'Поток для e2e темы потока.',
    courseKey: 'course-js-basics',
    moduleKey: 'mod-js-syntax',
    mentorKey: 'dev',
    status: 'active',
    startedAt: 'T-15d',
    ...extra,
  }) satisfies StreamDef;

const graduate = (
  key: string,
  personKey: string,
  streamKey: string,
  status: 'advanced' | 'not_advanced',
): StudentDef => ({
  key,
  uuid: id('student', key),
  personKey,
  streamKey,
  enrolledAt: 'T-15d',
  status,
  steps: [],
});

/**
 * Мир `core-education` плюс поток с темой (идёт, тема создана ботом), поток без
 * темы и выпускники: Айгуль и Бауржан без выбора, Диана — с выбором «дальше»
 * (его делает тест), Виктор — ментор школы с записью выпускника.
 */
const TOPIC_WORLD: WorldDefinition = {
  ...CORE_EDUCATION_WORLD,
  name: 'core-education-stream-topic',
  description: 'Мир с потоком, у которого есть тема в группе студентов',
  persons: [
    ...(CORE_EDUCATION_WORLD.persons ?? []),
    learner('adv', 'Айгуль', ADV_TG),
    learner('not', 'Бауржан', NOT_TG),
    learner('stayer', 'Диана', STAYER_TG),
    learner('bare', 'Фариза', BARE_TG),
  ],
  streams: [
    ...(CORE_EDUCATION_WORLD.streams ?? []),
    stream({
      key: 'stream-topic',
      uuid: STREAM_TOPIC,
      topic: { handle: OWN_TOPIC },
    }),
    stream({
      key: 'stream-bare',
      uuid: STREAM_BARE,
      title: 'JS Core — Поток без темы',
    }),
  ],
  students: [
    ...(CORE_EDUCATION_WORLD.students ?? []),
    graduate('adv-topic', 'adv', 'stream-topic', 'advanced'),
    graduate('not-topic', 'not', 'stream-topic', 'not_advanced'),
    graduate('stayer-topic', 'stayer', 'stream-topic', 'advanced'),
    graduate('mentor2-topic', 'mentor2', 'stream-topic', 'advanced'),
    graduate('bare-bare', 'bare', 'stream-bare', 'advanced'),
  ],
};

/** Мир со сменой группы: поток уже завершён и его срок вышел, а тема — другой группы. */
const FOREIGN_WORLD: WorldDefinition = {
  ...CORE_EDUCATION_WORLD,
  name: 'core-education-stream-topic-foreign',
  description: 'Мир с потоком, чья тема осталась в прежней группе',
  persons: [
    ...(CORE_EDUCATION_WORLD.persons ?? []),
    learner('foreign', 'Галия', FOREIGN_TG),
  ],
  streams: [
    ...(CORE_EDUCATION_WORLD.streams ?? []),
    stream({
      key: 'stream-foreign',
      uuid: STREAM_FOREIGN,
      status: 'completed',
      startedAt: 'T-40d',
      topic: { handle: FOREIGN_TOPIC, removeAt: 'T-1d' },
    }),
  ],
  students: [
    ...(CORE_EDUCATION_WORLD.students ?? []),
    graduate('foreign-foreign', 'foreign', 'stream-foreign', 'advanced'),
  ],
};

const labelsOf = (line: BotChatLine) =>
  line.keyboard.flat().map((button) => button.text);

describe('E2E: тема потока в группе студентов', () => {
  let world: BridgeWorld;

  const adv = () => world.person(ADV_TG);
  const not = () => world.person(NOT_TG);

  const clock = () => {
    const { clock: current } = world.app;
    if (current === undefined) throw new Error('у мира нет часов');
    return current;
  };

  const topics = () => world.api.topics(STUDENT_GROUP);
  const topicNames = () => topics().map((one) => one.name);
  const streamTopic = () => topics().find((one) => one.message_thread_id === 2);

  /** Темы, созданные ботом, и тема, которую создал человек. */
  const openTopics = async (title: string) => {
    for (const name of [title, MANUAL_TOPIC]) {
      const created = await world.api.createForumTopic({
        chat_id: STUDENT_GROUP,
        name,
      });
      expect(created.ok).toBe(true);
    }
  };

  const callsOf = (
    method: 'banChatMember' | 'unbanChatMember' | 'deleteForumTopic',
  ) => world.api.journal.filter((call) => call.method === method);

  /** Бан и разбан человека `tg` в группе студентов. */
  const exclusionsOf = (
    method: 'banChatMember' | 'unbanChatMember',
    tg: number,
  ) =>
    world.api.journal.filter(
      (call) =>
        call.method === method &&
        String(call.params.chat_id) === String(STUDENT_GROUP) &&
        call.params.user_id === tg,
    );

  const caller = (tg: number) => world.app.userByTelegramId(tg);

  const completeStream = async (streamId: string) => {
    expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        CompleteStreamUcDef.command({ streamId }),
        await caller(MENTOR_TG),
        testTrace(),
      ),
    );
  };

  const chooseNext = async (tg: number, preference: 'wants_next') => {
    expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        SetNextPreferenceUcDef.command({ streamId: STREAM_TOPIC, preference }),
        await caller(tg),
        testTrace(),
      ),
    );
  };

  const runAnnounce = async () =>
    expectOk(
      await world.app.runJob(StreamModuleDef, AnnounceTopicRemovalsJobDef),
    );

  const runRemoval = async () =>
    expectOk(await world.app.runJob(StreamModuleDef, RemoveStreamTopicsJobDef));

  /** Поток с темой завершён; ждём переименование, сообщение в тему и два личных. */
  const completeTopicStream = async () => {
    await openTopics(TOPIC_TITLE);
    await chooseNext(STAYER_TG, 'wants_next');
    await completeStream(STREAM_TOPIC);
    await waitUntil(
      () =>
        (streamTopic()?.messages.length ?? 0) > 0 &&
        adv().lines().length > 0 &&
        not().lines().length > 0,
    );
    await Bun.sleep(QUIET_MS);
  };

  const streamRows = async () =>
    JSON.parse(
      await readFile(join(world.dbDir, 'streams', 'streams.json'), 'utf8'),
    ) as Array<{
      uuid: string;
      title: string;
      topic?: { handle: string };
      topicRemovedAt?: number;
    }>;

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-topic-e2e', {
      world: TOPIC_WORLD,
      clock: {},
    });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('новый поток: в группе студентов создана тема с названием потока, ссылка записана в поток, в теме — одно приветствие без ссылок со стартом и местом', async () => {
    expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        CreateStreamUcDef.command({
          title: 'Основы JS — Поток осени',
          description: 'Набор на первый модуль',
          moduleId: 'a0a0a0a0-a0a0-a0a0-a0a0-a0a0a0a0a0a0',
          startDate: Date.UTC(2099, 0, 1, 14),
          venue: 'ул. Щукина, 5',
        }),
        await caller(MENTOR_TG),
        testTrace(),
      ),
    );
    await waitUntil(() => (topics()[0]?.messages.length ?? 0) > 0);
    await Bun.sleep(QUIET_MS);

    expect(topicNames()).toEqual(['Основы JS — Поток осени']);
    const [welcome, ...rest] = topics()[0]?.messages ?? [];
    expect(rest).toEqual([]);
    expect(welcome?.text).toContain(
      'Это тема потока «Основы JS — Поток осени»',
    );
    expect(welcome?.text).toContain('📅 Старт: 01.01.2099 в 19:00 (UTC+5)');
    expect(welcome?.text).toContain('📍 Место: ул. Щукина, 5');
    expect(welcome?.keyboard).toEqual([]);
    const created = (await streamRows()).find(
      (row) => row.title === 'Основы JS — Поток осени',
    );
    expect(created?.topic?.handle).toBe(OWN_TOPIC);
  });

  test('завершение потока с темой: тема переименована с «🏁 » в начале, в неё одно сообщение без ссылок с датой удаления; тема, созданная человеком, не тронута', async () => {
    await completeTopicStream();

    expect(topicNames()).toEqual([`🏁 ${TOPIC_TITLE}`, MANUAL_TOPIC]);
    const [message, ...rest] = streamTopic()?.messages ?? [];
    expect(rest).toEqual([]);
    expect(message?.text).toContain(`Поток «${TOPIC_TITLE}» завершён.`);
    expect(message?.text).toContain(`${REMOVAL_DAY} тема потока удалится.`);
    expect(message?.keyboard).toEqual([]);
    expect(topics().find((one) => one.name === MANUAL_TOPIC)?.messages).toEqual(
      [],
    );
  });

  test('завершение потока с темой: личное — только выпускникам без основания, с датой и строкой про карточку, без кнопки; выбравший «дальше», ментор школы и ментор потока не получают ничего', async () => {
    await completeTopicStream();

    expect(adv().lines()).toHaveLength(1);
    expect(adv().last().text).toContain(
      `${REMOVAL_DAY} тема потока удалится, и бот исключит тебя из группы студентов.`,
    );
    expect(adv().last().text).toContain(CARD_LINE);
    expect(adv().last().text).not.toContain('Чтобы остаться');
    expect(labelsOf(adv().last())).toEqual([]);
    expect(not().lines()).toHaveLength(1);
    expect(not().last().text).toContain(CARD_LINE);
    expect(not().last().text).not.toContain('Чтобы остаться');
    expect(labelsOf(not().last())).toEqual([]);
    for (const tg of [STAYER_TG, MENTOR2_TG, MENTOR_TG]) {
      expect(world.person(tg).lines()).toEqual([]);
    }
  });

  test('срок темы — день из сообщения: за минуту до его начала Job тему не трогает, в начале дня удаляет; исключены выпускники без выбора, остались выбравший и ментор; никому ничего не пишут; повторный прогон пуст', async () => {
    await completeTopicStream();
    const warned = [adv().lines().length, not().lines().length];

    clock().set(REMOVAL_START - 60_000);
    await runRemoval();
    await Bun.sleep(QUIET_MS);

    expect(callsOf('deleteForumTopic')).toEqual([]);
    expect(topics()).toHaveLength(2);

    clock().set(REMOVAL_START);
    await runRemoval();
    await waitUntil(
      () =>
        exclusionsOf('unbanChatMember', ADV_TG).length > 0 &&
        exclusionsOf('unbanChatMember', NOT_TG).length > 0,
    );
    await Bun.sleep(QUIET_MS);

    expect(callsOf('deleteForumTopic')).toHaveLength(1);
    expect(topicNames()).toEqual([MANUAL_TOPIC]);
    for (const tg of [ADV_TG, NOT_TG]) {
      expect(exclusionsOf('banChatMember', tg)).toHaveLength(1);
      expect(exclusionsOf('unbanChatMember', tg)).toHaveLength(1);
    }
    for (const tg of [STAYER_TG, MENTOR2_TG]) {
      expect(exclusionsOf('banChatMember', tg)).toEqual([]);
    }
    expect([adv().lines().length, not().lines().length]).toEqual(warned);
    expect(world.person(STAYER_TG).lines()).toEqual([]);

    const journal = world.api.journal.length;
    await runRemoval();
    await Bun.sleep(QUIET_MS);

    expect(world.api.journal).toHaveLength(journal);
  }, 15_000);

  test('за двое суток до удаления — напоминание: выпускникам без выбора одно личное с днём и «Что дальше?»; выбравший «дальше» и менторы — ничего; до окна тихо; повторный прогон пуст', async () => {
    await completeTopicStream();
    const warned = [adv().lines().length, not().lines().length];

    clock().set(ANNOUNCE_OPENS - 60_000);
    await runAnnounce();
    await Bun.sleep(QUIET_MS);

    expect([adv().lines().length, not().lines().length]).toEqual(warned);

    clock().set(ANNOUNCE_RUN);
    await runAnnounce();
    await waitUntil(
      () =>
        adv().lines().length > (warned[0] ?? 0) &&
        not().lines().length > (warned[1] ?? 0),
    );
    await Bun.sleep(QUIET_MS);

    expect([adv().lines().length, not().lines().length]).toEqual([
      (warned[0] ?? 0) + 1,
      (warned[1] ?? 0) + 1,
    ]);
    expect(adv().last().text).toContain(
      `Тема потока «${TOPIC_TITLE}» удалится ${REMOVAL_DAY}, и бот исключит тебя из группы студентов.`,
    );
    expect(labelsOf(adv().last())).toEqual([WHAT_NEXT]);
    expect(not().last().text).toContain('выбери «Хочу повторить»');
    expect(not().last().text).toContain(
      '«дальше» доступно только при итоге «Пройден».',
    );
    for (const tg of [STAYER_TG, MENTOR2_TG, MENTOR_TG]) {
      expect(world.person(tg).lines()).toEqual([]);
    }
    expect(topics()).toHaveLength(2);

    const lines = [adv().lines().length, not().lines().length];
    await runAnnounce();
    await Bun.sleep(QUIET_MS);

    expect([adv().lines().length, not().lines().length]).toEqual(lines);

    // Кнопка напоминания открывает «Что дальше?» — «Поток завершён» её не даёт (Д-4).
    await adv().press(WHAT_NEXT);

    expect(adv().last().text).toContain(TOPIC_TITLE);
    expect(labelsOf(adv().last())).toEqual(
      expect.arrayContaining([WANTS_NEXT, WANTS_REPEAT]),
    );
  }, 15_000);

  test('поток без темы: выпускнице — личное «темы нет, останешься до пересмотра», в группу ничего; Job её не исключает', async () => {
    const bare = world.person(BARE_TG);

    await completeStream(STREAM_BARE);
    await waitUntil(() => bare.lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(bare.lines()).toHaveLength(1);
    expect(bare.last().text).toContain(
      'Темы потока в группе нет — в группе студентов ты останешься до пересмотра выпускников.',
    );
    expect(bare.last().text).toContain(CARD_LINE);
    expect(labelsOf(bare.last())).toEqual([]);
    expect(topics()).toEqual([]);
    expect(world.api.chat(STUDENT_GROUP)).toEqual([]);

    clock().set(REMOVAL_START + 24 * 60 * 60 * 1000);
    await runRemoval();
    await Bun.sleep(QUIET_MS);

    expect(callsOf('deleteForumTopic')).toEqual([]);
    expect(callsOf('banChatMember')).toEqual([]);
  });
});

describe('E2E: тема потока — смена группы', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-topic-foreign-e2e', {
      world: FOREIGN_WORLD,
      clock: {},
    });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('тема прежней группы с вышедшим сроком: бот её не удаляет и никого не исключает, привязка снята; тема текущей группы не тронута; повторный прогон пуст', async () => {
    const manual = await world.api.createForumTopic({
      chat_id: STUDENT_GROUP,
      name: MANUAL_TOPIC,
    });
    expect(manual.ok).toBe(true);

    expectOk(await world.app.runJob(StreamModuleDef, RemoveStreamTopicsJobDef));
    await Bun.sleep(QUIET_MS);

    const methods = world.api.journal.map((call) => call.method);
    expect(methods).not.toContain('deleteForumTopic');
    expect(methods).not.toContain('banChatMember');
    expect(world.api.topics(STUDENT_GROUP).map((one) => one.name)).toEqual([
      MANUAL_TOPIC,
    ]);
    const row = (
      JSON.parse(
        await readFile(join(world.dbDir, 'streams', 'streams.json'), 'utf8'),
      ) as Array<{ uuid: string; topic?: unknown; topicRemovedAt?: unknown }>
    ).find((one) => one.uuid === STREAM_FOREIGN);
    expect(row).toBeDefined();
    expect(row).not.toHaveProperty('topic');
    expect(row).not.toHaveProperty('topicRemovedAt');

    const journal = world.api.journal.length;
    expectOk(await world.app.runJob(StreamModuleDef, RemoveStreamTopicsJobDef));
    await Bun.sleep(QUIET_MS);

    expect(world.api.journal).toHaveLength(journal);
    expect(world.person(FOREIGN_TG).lines()).toEqual([]);
  });
});
