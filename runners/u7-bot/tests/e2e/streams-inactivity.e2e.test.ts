import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  CompleteStepUcDef,
  GetStudentProgressUcDef,
  InactivitySweepJobDef,
  StreamModuleDef,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import type { BotChatLine } from 'dmg-ui/tg-bot/testing';
import { BridgeWorld } from '../helpers/bridge-world';
import { envelopeOf } from '../helpers/envelope-of';
import {
  dropStudent,
  markAbandoned,
  startSession,
} from '../helpers/student-fate';
import type { TestClock } from '../helpers/test-clock';
import { waitUntil } from '../helpers/wait-until';
import { CORE_EDUCATION_ANCHOR } from '../worlds';

// Уведомления о бездействии и об уходе студента на `dmg-ui` (Ф5 трека
// streams-dmg-ui): доставка одна — сообщение беседы, поэтому «ровно одно
// сообщение» проверяет, что кнопочной доставки прежнего механизма нет,
// а старая кнопка из прошлого сообщения ведёт на экран беседы.
// Время — управляемые часы мира: Андрей зачислен за 15 дней до якоря и не
// завершил ни одного шага, так что `startAt` = якорь − 10 дней — его 5-й день
// без активности. «Ничего не придёт» — по тишине `QUIET_MS`. Тексты экранов и
// уведомлений закреплены снимками видов; здесь — доставка, ссылки и порядок.

const ANDREY_TG = 1003; // «Андрей» — студент потока 2 (запись `f0f0…`)
const MENTOR_TG = 1004; // «Алексей» — ментор потока 2
const STUDENT_ID = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0';
const STREAM_ID = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
const STREAM_TITLE = 'JS Core — Поток 2';
const STEP_ID = 'd0d0d0d0-d0d0-d0d0-d0d0-d0d0d0d0d0d0';
/** Человека с таким uuid в мире нет: у уведомления нет собеседника. */
const LOST_USER_ID = 'dead0002-0000-4000-8000-000000000002';

const DAY = 24 * 60 * 60 * 1000;
/** Ожидание «ничего не придёт» — у подставного Telegram нет события «тишина». */
const QUIET_MS = 200;

const CARD_LINK = 'Карточка потока';
const CANDIDATE_LINK = '🛑 Кандидат на снятие';
const DROP_BUTTON = '🚪 Покинуть учёбу';
const REMOVE_BUTTON = '⚠️ Снять с учёбы';

const STALLED = 'Учёба стоит';
const CANDIDATE = 'Кандидат на снятие с учёбы';
const REMOVED = 'Ты снят с учёбы';
const REMOVED_BY_MENTOR = 'Ментор снял тебя с учёбы';
const LEFT = 'покинул учёбу';

/** Андрей бездействует 5 дней: зачислен за 15 дней до якоря, шагов нет. */
const FIFTH_DAY = CORE_EDUCATION_ANCHOR.getTime() - 10 * DAY;

const labelsOf = (line: BotChatLine): string[] =>
  line.keyboard.flat().map((button) => button.text);

const withText = (lines: readonly BotChatLine[], text: string) =>
  lines.filter((line) => line.text.includes(text));

/** Подписи всех кнопок всех сообщений чата. */
const allLabels = (lines: readonly BotChatLine[]): string[] =>
  lines.flatMap(labelsOf);

function clockOf(world: BridgeWorld): TestClock {
  const { clock } = world.app;
  if (clock === undefined) throw new Error('у мира нет часов');
  return clock;
}

const sweep = async (world: BridgeWorld) =>
  expectOk(await world.app.runJob(StreamModuleDef, InactivitySweepJobDef));

const studentRecord = async (world: BridgeWorld) => {
  const mentor = await world.app.userByTelegramId(MENTOR_TG);
  return expectOk(
    await world.app.apiApp.dispatch(
      StreamModuleDef,
      GetStudentProgressUcDef.command({ studentId: STUDENT_ID }),
      mentor,
      testTrace(),
    ),
  ).student;
};

describe('уведомления о бездействии и об уходе (BridgeWorld, два механизма)', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-inactivity-e2e', {
      clock: { startAt: FIFTH_DAY },
    });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('5-й день: студенту ровно одно сообщение «Учёба стоит» со ссылкой на карточку, без кнопки «Покинуть учёбу»; ментору ничего', async () => {
    const student = world.person(ANDREY_TG);
    const mentor = world.person(MENTOR_TG);

    await sweep(world);
    await waitUntil(() => student.lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(student.lines()).toHaveLength(1);
    const notice = student.last();
    expect(notice.text).toContain(STALLED);
    expect(notice.text).toContain('Ты не занимаешься уже 5 дней');
    expect(labelsOf(notice)).toEqual([CARD_LINK]);
    expect(allLabels(student.lines())).not.toContain(DROP_BUTTON);
    expect(mentor.lines()).toEqual([]);
  });

  test('ссылка «Учёба стоит» открывает карточку потока', async () => {
    const student = world.person(ANDREY_TG);
    await sweep(world);
    await waitUntil(() => student.lines().length > 0);

    await student.press(CARD_LINK);

    expect(student.last().text).toContain(STREAM_TITLE);
    expect(labelsOf(student.last())).toContain(DROP_BUTTON);
  });

  test('7-й день: ментору ровно одно «Кандидат на снятие» со ссылкой на экран кандидата, без кнопки «Снять с учёбы»; студенту повтор — одно сообщение', async () => {
    const student = world.person(ANDREY_TG);
    const mentor = world.person(MENTOR_TG);
    await sweep(world);
    await waitUntil(() => student.lines().length > 0);
    clockOf(world).advance(2 * DAY);

    await sweep(world);
    await waitUntil(() => mentor.lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(mentor.lines()).toHaveLength(1);
    const candidate = mentor.last();
    expect(candidate.text).toContain(CANDIDATE);
    expect(candidate.text).toContain('Андрей');
    expect(candidate.text).toContain(STREAM_TITLE);
    expect(candidate.text).toContain('не занимался 7 дней');
    expect(candidate.text).toContain('Уведомления были ранее отправлены');
    expect(labelsOf(candidate)).toEqual([CANDIDATE_LINK]);
    expect(allLabels(mentor.lines())).not.toContain(REMOVE_BUTTON);
    // Первое предупреждение 5-го дня и повтор 7-го — два сообщения, не четыре.
    expect(student.lines()).toHaveLength(2);
    expect(
      withText(student.lines(), 'Ты не занимаешься уже 7 дней'),
    ).toHaveLength(1);
    expect(allLabels(student.lines())).not.toContain(DROP_BUTTON);
  });

  test('ссылка кандидата — экран со свежими днями; «Снять с учёбы» с подтверждением, «Да» — карточка потока', async () => {
    const mentor = world.person(MENTOR_TG);
    clockOf(world).advance(2 * DAY);
    await sweep(world);
    await waitUntil(() => withText(mentor.lines(), CANDIDATE).length > 0);
    // Между уведомлением и открытием прошло ещё два дня: на экране — свежее число.
    clockOf(world).advance(2 * DAY);

    await mentor.press(CANDIDATE_LINK);

    const screen = mentor.last();
    expect(screen.text).toContain('Андрей');
    expect(screen.text).toContain('9 дней');
    expect(labelsOf(screen)).toContain(REMOVE_BUTTON);

    await mentor.press(REMOVE_BUTTON);

    expect(mentor.last().text).toContain(
      'Снять студента с учёбы за бездействие?',
    );
    expect(labelsOf(mentor.last())).toEqual(
      expect.arrayContaining(['Да', 'Нет']),
    );
    expect((await studentRecord(world)).status).toBe('active');

    await mentor.press('Да');

    expect(mentor.last().text).toContain(STREAM_TITLE);
    expect((await studentRecord(world)).status).toBe('abandoned');
  });

  test('после снятия: студент получает ровно одно «Ты снят с учёбы» со ссылкой на карточку; ментору «покинул» нет', async () => {
    const student = world.person(ANDREY_TG);
    const mentor = world.person(MENTOR_TG);
    clockOf(world).advance(2 * DAY);
    await sweep(world);
    await waitUntil(() => withText(mentor.lines(), CANDIDATE).length > 0);
    await mentor.press(CANDIDATE_LINK);
    await mentor.press(REMOVE_BUTTON);

    await mentor.press('Да');
    await waitUntil(() => withText(student.lines(), REMOVED).length > 0);
    await Bun.sleep(QUIET_MS);

    const removed = withText(student.lines(), REMOVED);
    expect(removed).toHaveLength(1);
    expect(removed[0]?.text).toContain(STREAM_TITLE);
    expect(removed[0]?.text).toContain('за бездействие');
    expect(removed[0]?.text).not.toContain(REMOVED_BY_MENTOR);
    expect(labelsOf(removed[0] as BotChatLine)).toEqual([CARD_LINK]);
    expect(withText(mentor.lines(), LEFT)).toEqual([]);
  });

  test('самовыход: ментору ровно одно «Студент покинул учёбу» ссылкой на карточку, студенту «Ты снят» нет', async () => {
    const student = world.person(ANDREY_TG);
    const mentor = world.person(MENTOR_TG);

    await dropStudent(world.app, {
      studentTelegramId: ANDREY_TG,
      streamId: STREAM_ID,
      studentId: STUDENT_ID,
    });
    await waitUntil(() => withText(mentor.lines(), LEFT).length > 0);
    await Bun.sleep(QUIET_MS);

    const left = withText(mentor.lines(), LEFT);
    expect(left).toHaveLength(1);
    expect(left[0]?.text).toContain('Андрей');
    expect(left[0]?.text).toContain(STREAM_TITLE);
    expect(left[0]?.text).toContain('по собственному желанию');
    expect(left[0]?.text).not.toContain('ℹ️');
    expect(labelsOf(left[0] as BotChatLine)).toEqual([CARD_LINK]);
    expect(withText(student.lines(), REMOVED)).toEqual([]);
    expect(withText(student.lines(), LEFT)).toEqual([]);
  });

  test('снятие по усмотрению ментора (by_mentor): студенту одно «Ментор снял тебя…» со ссылкой на карточку, ментору ничего', async () => {
    const student = world.person(ANDREY_TG);
    const mentor = world.person(MENTOR_TG);

    await markAbandoned(world.app, {
      callerTelegramId: MENTOR_TG,
      streamId: STREAM_ID,
      studentId: STUDENT_ID,
      cause: 'by_mentor',
    });
    await waitUntil(
      () => withText(student.lines(), REMOVED_BY_MENTOR).length > 0,
    );
    await Bun.sleep(QUIET_MS);

    const removed = withText(student.lines(), REMOVED_BY_MENTOR);
    expect(removed).toHaveLength(1);
    expect(removed[0]?.text).toContain(`«${STREAM_TITLE}»`);
    expect(removed[0]?.text).toContain('Если это ошибка — напиши ментору.');
    expect(removed[0]?.text).not.toContain('за бездействие');
    expect(labelsOf(removed[0] as BotChatLine)).toEqual([CARD_LINK]);
    expect(withText(student.lines(), REMOVED)).toEqual([]);
    expect(withText(mentor.lines(), REMOVED_BY_MENTOR)).toEqual([]);
    expect(withText(mentor.lines(), REMOVED)).toEqual([]);
    expect(withText(mentor.lines(), LEFT)).toEqual([]);
  });

  test('шаг сбрасывает цепочку: после завершения шага через 3 дня Job молчит', async () => {
    const student = world.person(ANDREY_TG);
    const mentor = world.person(MENTOR_TG);
    const actor = await world.app.userByTelegramId(ANDREY_TG);
    await startSession(world.app, {
      studentTelegramId: ANDREY_TG,
      streamId: STREAM_ID,
      studentId: STUDENT_ID,
    });
    expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        CompleteStepUcDef.command({
          studentId: STUDENT_ID,
          streamId: STREAM_ID,
          stepId: STEP_ID,
        }),
        actor,
        testTrace(),
      ),
    );
    await Bun.sleep(QUIET_MS);
    const before = [student.lines().length, mentor.lines().length];

    // Бездействие — 3 дня < порога 5: цепочка сброшена активностью.
    clockOf(world).advance(3 * DAY);
    await sweep(world);
    await Bun.sleep(QUIET_MS);

    expect([student.lines().length, mentor.lines().length]).toEqual(before);
  });

  test('получатель без собеседника: доставки нет, исключения нет, в логе warn; следующее уведомление доходит', async () => {
    const student = world.person(ANDREY_TG);
    const warning = (userId: string) =>
      world.app.eventBus.publish(
        envelopeOf(
          StudentEvents.inactivityWarning,
          { studentId: STUDENT_ID, userId, streamId: STREAM_ID, days: 5 },
          { aggregateId: STUDENT_ID },
        ),
      );

    warning(LOST_USER_ID);
    await waitUntil(() =>
      world.logger.records.some(
        (record) =>
          record.level === 'warn' && record.message.includes('нет собеседника'),
      ),
    );
    await Bun.sleep(QUIET_MS);

    expect(
      world.logger.records.some(
        (record) =>
          record.level === 'warn' && record.message.includes('нет собеседника'),
      ),
    ).toBe(true);
    expect(
      world.api.journal.filter((call) => call.method === 'sendMessage'),
    ).toEqual([]);
    // Тишина — не сбой доставки: то же событие для живого человека доходит.
    warning((await world.app.userByTelegramId(ANDREY_TG)).user.uuid);
    await waitUntil(() => student.lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(withText(student.lines(), STALLED)).toHaveLength(1);
  });

  test('старая кнопка из прошлого сообщения жива: «Снять с учёбы» старого механизма открывает экран кандидата беседы со свежими днями, студент не снят', async () => {
    clockOf(world).advance(2 * DAY);
    const planted = await world.plantLegacyScreen(
      MENTOR_TG,
      { path: 'stream/inactivity', seq: 4 },
      {
        text: REMOVE_BUTTON,
        code: `stream:inactivity:mark-abandoned:${STUDENT_ID}`,
      },
    );
    world = await world.restart();
    const mentor = world.person(MENTOR_TG);

    await mentor.tap(planted.data, planted.line.message_id);

    const screen = mentor.last();
    expect(screen.text).toContain('Андрей');
    expect(screen.text).toContain('7 дней');
    expect(screen.text).not.toContain('Снять студента');
    expect(labelsOf(screen)).toContain(REMOVE_BUTTON);
    expect(labelsOf(screen)).not.toContain('❌ Отмена');
    expect(world.dialogOf(MENTOR_TG)?.path).toBe('stream/bridge');
    expect((await studentRecord(world)).status).toBe('active');
  });
});
