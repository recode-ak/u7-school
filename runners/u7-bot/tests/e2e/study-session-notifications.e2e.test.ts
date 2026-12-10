import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  GetStudentProgressUcDef,
  SessionSweepJobDef,
  StreamModuleDef,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import type { BotChatLine } from 'dmg-ui/tg-bot/testing';
import { BotWorld, buttonData } from '../helpers/bot-world';
import { startSession } from '../helpers/student-fate';
import { waitUntil } from '../helpers/wait-until';

// Уведомления занятия на боевой сборке бота; время ведут часы мира, обход —
// `SessionSweepJobDef`:
// - Д (напоминание за 20 минут): Job → «Продолжаю» → UC от имени студента —
//   ответ-тост, напоминание сменилось ответом без кнопок (D-UI-150);
// - Д («закрыто по таймеру»): Job → «Вернуть» → занятие открыто; затем
//   «Завершить занятие» прежнего напоминания закрывает его;
// - Д (отказ действия): «Завершить» уже закрытого занятия — текст ошибки в
//   ответе и на месте напоминания.
// Граница: тексты — снимки; кнопки и ссылка на хаб — код уведомлений
// `frontend/learning`; отказы `SESSION_SUPERSEDED`, `RETURN_EXPIRED` и окно
// возврата — агрегат студента; чужая кнопка — пакет `dmg-ui`.

const ANDREY_TG = 1003; // студент потока 2
const MENTOR_TG = 1004;
const STREAM_ID = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1'; // «JS Core — Поток 2»
const STUDENT_ID = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0'; // запись Андрея

const MINUTE = 60_000;
const IDLE_MINUTES = 60;

const CONTINUE = '▶️ Продолжаю';
const END = '⏹ Завершить занятие';
const RETURN = '↩️ Я занимался — вернуть';
const CONTINUE_REPLY = '▶️ Занятие продолжается. Таймер начался заново.';
const RETURN_REPLY =
  '↩️ Занятие возвращено: перерыв засчитан. Таймер начался заново.';

const labelsOf = (line: BotChatLine) =>
  line.keyboard.flat().map((button) => button.text);

describe('E2E: уведомления занятия (BotWorld, часы мира)', () => {
  let world: BotWorld;
  let startedAt: number;

  beforeEach(async () => {
    world = await BotWorld.create('study-session-notifications-e2e', {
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

  /** Напоминание за 20 минут доставлено; возвращает его сообщение. */
  const remind = async (): Promise<BotChatLine> => {
    clock().advance((IDLE_MINUTES - 20) * MINUTE);
    await sweep();
    return lineWith(CONTINUE);
  };

  /** Занятие закрыто таймером: напоминание и сообщение «Вернуть» доставлены. */
  const closeByTimer = async () => {
    const reminder = await remind();
    clock().advance(20 * MINUTE);
    await sweep();
    return { reminder, timedOut: await lineWith(RETURN) };
  };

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
});
