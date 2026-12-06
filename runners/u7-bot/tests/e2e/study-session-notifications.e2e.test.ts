import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  GetStudentProgressUcDef,
  SessionSweepJobDef,
  StreamModuleDef,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import type { BotChatLine } from 'dmg-ui/tg-bot/testing';
import { BridgeWorld, buttonData } from '../helpers/bridge-world';
import { startSession } from '../helpers/student-fate';
import { waitUntil } from '../helpers/wait-until';

// Уведомления занятия на `dmg-ui`: напоминание за 15
// минут до автозакрытия («Продолжаю», «Завершить занятие», ссылка на хаб) и
// «занятие закрыто по таймеру» с «Вернуть». Нажатие действия уведомления —
// одно: ответ-тост (`reply`), сообщение не меняется (D-UI-147); отказ UC —
// текст ошибки. Время ведут часы мира, обход — `SessionSweepJobDef`.
// Тексты и права экранов — в `platform/ui` и `frontend/learning`; здесь —
// проводка событие → сообщение → нажатие → UC.

const ANDREY_TG = 1003; // студент потока 2
const MARINA_TG = 1007; // другой человек: чужую кнопку нажать не может
const MENTOR_TG = 1004;
const STREAM_ID = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1'; // «JS Core — Поток 2»
const STUDENT_ID = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0'; // запись Андрея

const MINUTE = 60_000;
const IDLE_MINUTES = 60;
const RETURN_WINDOW_MINUTES = 180;

const CONTINUE = '▶️ Продолжаю';
const END = '⏹ Завершить занятие';
const RETURN = '↩️ Я занимался — вернуть';
const HUB = '🎓 Моя учёба';
const CONTINUE_REPLY = '▶️ Занятие продолжается. Таймер начался заново.';
const END_REPLY = '⏹ Занятие завершено. Итог — в «🎓 Моя учёба».';
const RETURN_REPLY =
  '↩️ Занятие возвращено: перерыв засчитан. Таймер начался заново.';

const labelsOf = (line: BotChatLine) =>
  line.keyboard.flat().map((button) => button.text);

describe('E2E: уведомления занятия (BridgeWorld, часы мира)', () => {
  let world: BridgeWorld;
  let startedAt: number;

  beforeEach(async () => {
    world = await BridgeWorld.create('study-session-notifications-e2e', {
      clock: {},
    });
    startedAt = clock().now();
    await startSession(world.app, {
      studentTelegramId: ANDREY_TG,
      streamId: STREAM_ID,
      studentId: STUDENT_ID,
    });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  function clock() {
    const { clock: testClock } = world.app;
    if (testClock === undefined) throw new Error('у мира нет часов');
    return testClock;
  }

  const sweep = async () =>
    expectOk(await world.app.runJob(StreamModuleDef, SessionSweepJobDef));

  /** Сообщение чата Андрея с кнопкой `label`; ждёт доставки. */
  const lineWith = async (label: string): Promise<BotChatLine> => {
    const andrey = world.person(ANDREY_TG);
    await waitUntil(() =>
      andrey.lines().some((line) => labelsOf(line).includes(label)),
    );
    const line = andrey
      .lines()
      .findLast((candidate) => labelsOf(candidate).includes(label));
    if (line === undefined) throw new Error(`нет сообщения с «${label}»`);
    return line;
  };

  /** Занятие записи Андрея глазами ментора. */
  /** Сообщение Андрея по id — после правки на месте. */
  const lineById = (messageId: number): BotChatLine => {
    const line = world
      .person(ANDREY_TG)
      .lines()
      .find((candidate) => candidate.message_id === messageId);
    if (line === undefined) throw new Error(`нет сообщения ${messageId}`);
    return line;
  };

  const sessionOf = async () => {
    const mentor = await world.app.userByTelegramId(MENTOR_TG);
    return expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        GetStudentProgressUcDef.command({ studentId: STUDENT_ID }),
        mentor,
        testTrace(),
      ),
    ).student.session;
  };

  /** Напоминание за 15 минут доставлено; возвращает его сообщение. */
  const remind = async (): Promise<BotChatLine> => {
    clock().advance((IDLE_MINUTES - 15) * MINUTE);
    await sweep();
    return lineWith(CONTINUE);
  };

  /** Занятие закрыто таймером: напоминание и сообщение «Вернуть» доставлены. */
  const closeByTimer = async () => {
    const reminder = await remind();
    clock().advance(15 * MINUTE);
    await sweep();
    return { reminder, timedOut: await lineWith(RETURN) };
  };

  test('напоминание за 15 минут: «Продолжаю», «Завершить занятие» и ссылка на хаб', async () => {
    const reminder = await remind();

    expect(labelsOf(reminder)).toEqual(
      expect.arrayContaining([CONTINUE, END, HUB]),
    );
  });

  test('одно нажатие «Продолжаю»: ответ-тост, напоминание сменилось ответом без кнопок (D-UI-150), таймер заново', async () => {
    const reminder = await remind();
    const continuedAt = clock().now();

    await world
      .person(ANDREY_TG)
      .tap(buttonData(reminder, CONTINUE), reminder.message_id);

    expect(world.lastAnswer()).toBe(CONTINUE_REPLY);
    const after = lineById(reminder.message_id);
    expect(after.text).toBe(CONTINUE_REPLY);
    expect(labelsOf(after)).toEqual([]);
    expect((await sessionOf()).open?.lastActionAt).toBe(continuedAt);
    expect((await sessionOf()).open?.startedAt).toBe(startedAt);
  });

  test('«Завершить занятие» из напоминания: занятие закрыто, напоминание сменилось ответом без кнопок', async () => {
    const reminder = await remind();

    await world
      .person(ANDREY_TG)
      .tap(buttonData(reminder, END), reminder.message_id);

    expect(world.lastAnswer()).toBe(END_REPLY);
    const after = lineById(reminder.message_id);
    expect(after.text).toBe(END_REPLY);
    expect(labelsOf(after)).toEqual([]);
    expect((await sessionOf()).open).toBeUndefined();
  });

  test('занятие закрыто таймером: «Вернуть» — одно нажатие, занятие открыто, помечено возвращённым', async () => {
    const { reminder, timedOut } = await closeByTimer();
    expect((await sessionOf()).open).toBeUndefined();
    expect((await sessionOf()).last?.closedBy).toBe('timeout');

    await world
      .person(ANDREY_TG)
      .tap(buttonData(timedOut, RETURN), timedOut.message_id);

    expect(world.lastAnswer()).toBe(RETURN_REPLY);
    expect((await sessionOf()).open).toBeDefined();

    // Закрытое после возврата занятие помнит, что его возвращали.
    await world
      .person(ANDREY_TG)
      .tap(buttonData(reminder, END), reminder.message_id);
    expect((await sessionOf()).last?.returned).toBe(true);
  });

  test('«Вернуть» после начала нового занятия — отказ «прошлое вернуть нельзя»', async () => {
    const { timedOut } = await closeByTimer();
    await startSession(world.app, {
      studentTelegramId: ANDREY_TG,
      streamId: STREAM_ID,
      studentId: STUDENT_ID,
    });

    await world
      .person(ANDREY_TG)
      .tap(buttonData(timedOut, RETURN), timedOut.message_id);

    expect(world.lastAnswer()).toBe(StudentErrors.SESSION_SUPERSEDED.label);
    expect((await sessionOf()).open?.startedAt).not.toBe(startedAt);
  });

  test('«Вернуть» после срока (3 часа) — отказ «срок возврата истёк»', async () => {
    const { timedOut } = await closeByTimer();
    clock().advance((RETURN_WINDOW_MINUTES + 1) * MINUTE);

    await world
      .person(ANDREY_TG)
      .tap(buttonData(timedOut, RETURN), timedOut.message_id);

    expect(world.lastAnswer()).toBe(StudentErrors.RETURN_EXPIRED.label);
    expect((await sessionOf()).open).toBeUndefined();
  });

  test('«Завершить занятие» из напоминания, когда занятие уже закрыто, — отказ «занятие уже закрыто»', async () => {
    const { reminder } = await closeByTimer();

    await world
      .person(ANDREY_TG)
      .tap(buttonData(reminder, END), reminder.message_id);

    expect(world.lastAnswer()).toBe(StudentErrors.SESSION_NOT_OPEN.label);
    // Отказ ожидаемый (catches): напоминание закрыто текстом отказа.
    const after = lineById(reminder.message_id);
    expect(after.text).toBe(StudentErrors.SESSION_NOT_OPEN.label);
    expect(labelsOf(after)).toEqual([]);
  });

  test('чужая кнопка: человек, не получатель уведомления, занятие не продлевает', async () => {
    const reminder = await remind();
    const lastActionAt = (await sessionOf()).open?.lastActionAt;
    clock().advance(MINUTE);

    await world
      .person(MARINA_TG)
      .tap(buttonData(reminder, CONTINUE), reminder.message_id);

    expect((await sessionOf()).open?.lastActionAt).toBe(lastActionAt);
  });
});
