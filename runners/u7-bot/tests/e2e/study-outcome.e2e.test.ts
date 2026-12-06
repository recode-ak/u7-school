import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  ActivateStreamUcDef,
  CompleteStepUcDef,
  CreateStreamUcDef,
  EnrollStudentUcDef,
  GetStudentByUserUcDef,
  GetStudentInStreamUcDef,
  StreamModuleDef,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import {
  ListUserWishesUcDef,
  WishModuleDef,
} from '@u7-scl/domain/wish/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import type { BotChatLine } from 'dmg-ui/tg-bot/testing';
import { BridgeWorld } from '../helpers/bridge-world';
import { envelopeOf } from '../helpers/envelope-of';
import {
  completeStudent,
  makeStudentActive,
  startSession,
} from '../helpers/student-fate';
import { waitUntil } from '../helpers/wait-until';

// Итог модуля и конец программы на `dmg-ui`:
// 1) студент отметил последний шаг → ментору потока ровно одно сообщение
//    «пора поставить итог» со ссылкой на «📊 Прогресс студента» (`programFinished`);
// 2) ментор поставил итог → студенту ровно одно сообщение «🎓 итог» с кнопкой
//    «🤔 Что дальше?» по каждому из трёх исходов (`studyOutcome`); на последнем
//    модуле курса — «Курс пройден»;
// 3) первая постановка — только «🎓 итог»; смена исхода — студенту ещё одно
//    сообщение «итог изменён» с новым исходом (`studyOutcomeChanged`), повтор
//    того же исхода — ничего (домен публикует `completed` при первой
//    постановке, `outcomeChanged` — при смене); экран по ссылке читает
//    актуальный исход, выбор «дальше» при смене сбрасывается;
// 4) получатель без собеседника — тишина и `warn` в логе; поток без ментора —
//    тишина. «Ничего не придёт» — по тишине `QUIET_MS`. Тексты видов закреплены
//    снимками и тестами видов; здесь — доставка, исходы, ссылки и порядок.

const MENTOR_TG = 1004; // «Алексей» — ментор потоков мира
const ANDREY_TG = 1003; // «Андрей» — учится в потоке 2 (запись `f0f0…`)
const MARINA_TG = 1007; // «Марина» — запись потока 2 (`f1f1…`), прошла модуль
const OLEG_TG = 1008; // «Олег» — запись потока 2 (`f2f2…`), не освоил модуль

const STREAM_ID = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
const STREAM_TITLE = 'JS Core — Поток 2';
const ANDREY_STUDENT = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0';
const MARINA_STUDENT = 'f1f1f1f1-f1f1-f1f1-f1f1-f1f1f1f1f1f1';
const OLEG_STUDENT = 'f2f2f2f2-f2f2-f2f2-f2f2-f2f2f2f2f2f2';

const FIRST_MODULE = 'a0a0a0a0-a0a0-a0a0-a0a0-a0a0a0a0a0a0'; // JavaScript Основы: за ним в курсе есть модуль
const LAST_MODULE = 'a1a1a1a1-b1b1-4b1b-8b1b-b1b1b1b1b1b1'; // последний модуль курса
/** Шаги модуля `FIRST_MODULE` в порядке выдачи: на последнем — программа пройдена. */
const PROGRAM_STEPS = [
  'd0d0d0d0-d0d0-d0d0-d0d0-d0d0d0d0d0d0',
  'd1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1d1',
  'd2d2d2d2-d2d2-d2d2-d2d2-d2d2d2d2d2d2',
  'd6d6d6d6-d6d6-d6d6-d6d6-d6d6d6d6d6d6',
  'd7d7d7d7-d7d7-d7d7-d7d7-d7d7d7d7d7d7',
] as const;

/** Поток и человек, которых нет в мире: состава потока нет, у человека нет собеседника. */
const LOST_STREAM_ID = 'dead0001-0000-4000-8000-000000000001';
const LOST_USER_ID = 'dead0002-0000-4000-8000-000000000002';

const QUIET_MS = 200;

const WHAT_NEXT = '🤔 Что дальше?';
const PROGRESS_LINK = '📊 Прогресс студента';
const CHANGED = 'изменён';
const WANTS_NEXT = '🎯 Хочу учиться дальше';
const WANTS_NEXT_DISABLED = '🚫 🎯 Хочу учиться дальше';
const WANTS_REPEAT = '🔁 Хочу повторить';
const UNDECIDED = '🤔 Пока не решил';
const TO_STREAM = 'К потоку';
const FINISHED = 'пора поставить итог';

const labelsOf = (line: BotChatLine): string[] =>
  line.keyboard.flat().map((button) => button.text);

/** Сообщения чата с кнопкой `label`. */
const withButton = (lines: readonly BotChatLine[], label: string) =>
  lines.filter((line) => labelsOf(line).includes(label));

/** Сообщения чата с текстом `text`. */
const withText = (lines: readonly BotChatLine[], text: string) =>
  lines.filter((line) => line.text.includes(text));

describe('программа пройдена — ментору (BridgeWorld)', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('study-outcome-finished-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Студент Андрей отмечает шаг `stepId` — от своего имени; результат вызывающему не нужен. */
  const completeStep = async (stepId: string) => {
    await startSession(world.app, {
      studentTelegramId: ANDREY_TG,
      streamId: STREAM_ID,
      studentId: ANDREY_STUDENT,
    });
    return world.app.apiApp.dispatch(
      StreamModuleDef,
      CompleteStepUcDef.command({
        studentId: ANDREY_STUDENT,
        streamId: STREAM_ID,
        stepId,
      }),
      await world.app.userByTelegramId(ANDREY_TG),
      testTrace(),
    );
  };

  /** Андрей проходит всю программу модуля шаг за шагом. */
  const finishProgram = async () => {
    for (const stepId of PROGRAM_STEPS) {
      expectOk(await completeStep(stepId));
    }
  };

  test('последний шаг: ментору ровно одно сообщение «пора поставить итог» со ссылкой на прогресс студента; студенту этого сообщения нет', async () => {
    const mentor = world.person(MENTOR_TG);
    const andrey = world.person(ANDREY_TG);

    await finishProgram();
    await waitUntil(() => withText(mentor.lines(), FINISHED).length > 0);
    await Bun.sleep(QUIET_MS);

    const notices = withText(mentor.lines(), FINISHED);
    expect(notices).toHaveLength(1);
    expect(notices[0]?.text).toContain('Андрей');
    expect(notices[0]?.text).toContain(STREAM_TITLE);
    expect(labelsOf(notices[0] as BotChatLine)).toEqual([PROGRESS_LINK]);
    expect(withText(andrey.lines(), FINISHED)).toEqual([]);
  });

  test('ссылка сообщения открывает прогресс студента, прошедшего программу', async () => {
    const mentor = world.person(MENTOR_TG);
    await finishProgram();
    await waitUntil(() => withText(mentor.lines(), FINISHED).length > 0);

    await mentor.press(PROGRESS_LINK);

    expect(mentor.last().text).toContain('Андрей');
    expect(mentor.last().text).toContain(STREAM_TITLE);
  });

  test('шаги до последнего: сообщения нет; повтор последнего шага — второго сообщения нет', async () => {
    const mentor = world.person(MENTOR_TG);

    for (const stepId of PROGRAM_STEPS.slice(0, -1)) {
      expectOk(await completeStep(stepId));
    }
    await Bun.sleep(QUIET_MS);

    expect(withText(mentor.lines(), FINISHED)).toEqual([]);

    const last = PROGRAM_STEPS.at(-1) as string;
    expectOk(await completeStep(last));
    await waitUntil(() => withText(mentor.lines(), FINISHED).length > 0);
    // Повтор того же шага: домен может отказать или промолчать — важно, что сообщения нет.
    await completeStep(last);
    await Bun.sleep(QUIET_MS);

    expect(withText(mentor.lines(), FINISHED)).toHaveLength(1);
  });
});

describe('итог по модулю — студенту (BridgeWorld)', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('study-outcome-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Запись из мира возвращается в учёбу (иначе `completed` уже был бы) и ментор ставит итог. */
  const setOutcome = async (
    studentId: string,
    outcome: 'advanced' | 'not_advanced' | 'unfinished',
  ) => {
    await completeStudent(world.app, {
      callerTelegramId: MENTOR_TG,
      streamId: STREAM_ID,
      studentId,
      outcome,
    });
  };

  const reopen = (studentId: string) => makeStudentActive(world.app, studentId);

  /** Выбор «что дальше» записи Марины — глазами домена. */
  const nextOfMarina = async () => {
    const actor = await world.app.userByTelegramId(MARINA_TG);
    return expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        GetStudentInStreamUcDef.command({ streamId: STREAM_ID }),
        actor,
        testTrace(),
      ),
    ).student?.completionDetails?.nextPreference;
  };

  /** Активные желания Марины — цель-модуль. */
  const wishesOfMarina = async () => {
    const actor = await world.app.userByTelegramId(MARINA_TG);
    return expectOk(
      await world.app.apiApp.dispatch(
        WishModuleDef,
        ListUserWishesUcDef.command({}),
        actor,
        testTrace(),
      ),
    ).filter((wish) => ['expressed', 'confirmed'].includes(wish.status));
  };

  test('advanced: студенту ровно одно сообщение с кнопкой «Что дальше?»; по нажатию — три выбора и «К потоку»', async () => {
    const marina = world.person(MARINA_TG);
    await reopen(MARINA_STUDENT);

    await setOutcome(MARINA_STUDENT, 'advanced');
    await waitUntil(() => withButton(marina.lines(), WHAT_NEXT).length > 0);
    await Bun.sleep(QUIET_MS);

    const notices = withButton(marina.lines(), WHAT_NEXT);
    expect(notices).toHaveLength(1);
    expect(notices[0]?.text).toContain(STREAM_TITLE);
    expect(notices[0]?.text).not.toContain('Курс пройден');
    expect(withText(marina.lines(), CHANGED)).toEqual([]);

    await marina.press(WHAT_NEXT);

    expect(marina.last().text).toContain('Что дальше?');
    expect(marina.last().text).toContain(STREAM_TITLE);
    expect(labelsOf(marina.last())).toEqual(
      expect.arrayContaining([WANTS_NEXT, WANTS_REPEAT, UNDECIDED, TO_STREAM]),
    );
    expect(labelsOf(marina.last())).not.toContain(WANTS_NEXT_DISABLED);
  });

  test.each([
    ['not_advanced', OLEG_TG, OLEG_STUDENT, 'пройден, но не освоен'],
    ['unfinished', ANDREY_TG, ANDREY_STUDENT, 'не пройден'],
  ] as const)(
    '%s: ровно одно сообщение с итогом; экран «Что дальше?» — «повторить», «не решил», «К потоку», а «дальше» отключено',
    async (outcome, tg, studentId, phrase) => {
      const person = world.person(tg);
      if (outcome === 'not_advanced') await reopen(studentId);

      await setOutcome(studentId, outcome);
      await waitUntil(() => withButton(person.lines(), WHAT_NEXT).length > 0);
      await Bun.sleep(QUIET_MS);

      const notices = withButton(person.lines(), WHAT_NEXT);
      expect(notices).toHaveLength(1);
      expect(notices[0]?.text).toContain(STREAM_TITLE);
      expect(notices[0]?.text).toContain(phrase);
      expect(notices[0]?.text).toContain('Хочу повторить');

      await person.press(WHAT_NEXT);

      expect(person.last().text).toContain('Что дальше?');
      expect(labelsOf(person.last())).toEqual(
        expect.arrayContaining([
          WANTS_REPEAT,
          UNDECIDED,
          TO_STREAM,
          WANTS_NEXT_DISABLED,
        ]),
      );
      expect(labelsOf(person.last())).not.toContain(WANTS_NEXT);
    },
  );

  test('advanced на последнем модуле курса: «🎉 Курс пройден» с кнопкой «Что дальше?»', async () => {
    const marina = world.person(MARINA_TG);
    const mentor = await world.app.userByTelegramId(MENTOR_TG);
    const actor = await world.app.userByTelegramId(MARINA_TG);

    // Ментор открывает поток на последнем модуле, Марина (прошла первый) записывается, поток идёт.
    const stream = expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        CreateStreamUcDef.command({
          title: 'Алгоритмика — Финальный поток',
          description: 'Последний модуль программы',
          moduleId: LAST_MODULE,
          startDate: Date.UTC(2099, 0, 1, 14),
        }),
        mentor,
        testTrace(),
      ),
    );
    expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        EnrollStudentUcDef.command({ streamId: stream.streamId }),
        actor,
        testTrace(),
      ),
    );
    const record = expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        GetStudentByUserUcDef.command({ userId: actor.user.uuid }),
        actor,
        testTrace(),
      ),
    );
    expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        ActivateStreamUcDef.command({ streamId: stream.streamId }),
        mentor,
        testTrace(),
      ),
    );

    await completeStudent(world.app, {
      callerTelegramId: MENTOR_TG,
      streamId: stream.streamId,
      studentId: record.uuid,
      outcome: 'advanced',
    });
    await waitUntil(() => withButton(marina.lines(), WHAT_NEXT).length > 0);
    await Bun.sleep(QUIET_MS);

    const notices = withButton(marina.lines(), WHAT_NEXT);
    expect(notices).toHaveLength(1);
    expect(notices[0]?.text).toContain('Курс пройден');
    expect(notices[0]?.text).toContain('Поздравляем');
  });

  test('смена исхода: студенту ещё одно сообщение «итог изменён» с новым исходом и кнопкой «Что дальше?»; прежнее «итог» не повторяется; экран по ссылке показывает актуальный исход', async () => {
    const marina = world.person(MARINA_TG);
    await reopen(MARINA_STUDENT);
    await setOutcome(MARINA_STUDENT, 'advanced');
    await waitUntil(() => withButton(marina.lines(), WHAT_NEXT).length > 0);
    await Bun.sleep(QUIET_MS);

    await setOutcome(MARINA_STUDENT, 'not_advanced');
    await waitUntil(() => withText(marina.lines(), CHANGED).length > 0);
    await Bun.sleep(QUIET_MS);

    const changed = withText(marina.lines(), CHANGED);
    expect(changed).toHaveLength(1);
    expect(changed[0]?.text).toContain(STREAM_TITLE);
    expect(changed[0]?.text).toContain('пройден, но не освоен');
    expect(labelsOf(changed[0] as BotChatLine)).toEqual([WHAT_NEXT]);
    const first = withButton(marina.lines(), WHAT_NEXT).filter(
      (line) => !line.text.includes(CHANGED),
    );
    expect(first).toHaveLength(1);

    await marina.press(WHAT_NEXT);

    expect(marina.last().text).toContain('пройден, но не освоен');
    expect(labelsOf(marina.last())).toContain(WANTS_NEXT_DISABLED);
    expect(labelsOf(marina.last())).not.toContain(WANTS_NEXT);
  });

  test('повтор того же исхода — нового сообщения нет: «итог изменён» остаётся одно', async () => {
    const marina = world.person(MARINA_TG);
    await reopen(MARINA_STUDENT);
    await setOutcome(MARINA_STUDENT, 'advanced');
    await waitUntil(() => withButton(marina.lines(), WHAT_NEXT).length > 0);
    await setOutcome(MARINA_STUDENT, 'not_advanced');
    await waitUntil(() => withText(marina.lines(), CHANGED).length > 0);
    await Bun.sleep(QUIET_MS);
    const before = marina.lines().length;

    await setOutcome(MARINA_STUDENT, 'not_advanced');
    await Bun.sleep(QUIET_MS);

    expect(withText(marina.lines(), CHANGED)).toHaveLength(1);
    expect(marina.lines()).toHaveLength(before);
  });

  test('смена исхода сбрасывает выбор «дальше»: желание отменено, выбор — «не решил»', async () => {
    const marina = world.person(MARINA_TG);
    await reopen(MARINA_STUDENT);
    await setOutcome(MARINA_STUDENT, 'advanced');
    await waitUntil(() => withButton(marina.lines(), WHAT_NEXT).length > 0);
    await marina.press(WHAT_NEXT);
    await marina.press(WANTS_NEXT);
    await waitUntil(async () => (await wishesOfMarina()).length > 0);
    expect(await nextOfMarina()).toBe('wants_next');

    await setOutcome(MARINA_STUDENT, 'not_advanced');
    await waitUntil(async () => (await wishesOfMarina()).length === 0);
    await Bun.sleep(QUIET_MS);

    expect(await wishesOfMarina()).toEqual([]);
    expect(await nextOfMarina()).toBe('undecided');
  });
});

describe('получатель без собеседника и поток без ментора (BridgeWorld)', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('study-outcome-quiet-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  const warnedNoChat = () =>
    world.logger.records.some(
      (record) =>
        record.level === 'warn' && record.message.includes('нет собеседника'),
    );

  const completed = (userId: string) =>
    world.app.eventBus.publish(
      envelopeOf(
        StudentEvents.completed,
        {
          studentId: ANDREY_STUDENT,
          userId,
          streamId: STREAM_ID,
          moduleId: FIRST_MODULE,
          outcome: 'advanced',
        },
        { aggregateId: ANDREY_STUDENT },
      ),
    );

  test('итог для человека без собеседника: сообщения нет, в логе warn «нет собеседника»; то же событие для живого человека доходит', async () => {
    const andrey = world.person(ANDREY_TG);

    completed(LOST_USER_ID);
    await waitUntil(warnedNoChat);
    await Bun.sleep(QUIET_MS);

    expect(warnedNoChat()).toBe(true);
    for (const tg of [ANDREY_TG, MARINA_TG, OLEG_TG]) {
      expect(withButton(world.person(tg).lines(), WHAT_NEXT)).toEqual([]);
    }
    // Тишина — не сбой доставки: то же событие для живого человека доходит.
    completed((await world.app.userByTelegramId(ANDREY_TG)).user.uuid);
    await waitUntil(() => withButton(andrey.lines(), WHAT_NEXT).length > 0);
    await Bun.sleep(QUIET_MS);

    expect(withButton(andrey.lines(), WHAT_NEXT)).toHaveLength(1);
  });

  test('программа пройдена для потока без ментора (потока нет в мире): тишина', async () => {
    const andrey = await world.app.userByTelegramId(ANDREY_TG);

    world.app.eventBus.publish(
      envelopeOf(
        StudentEvents.programFinished,
        {
          studentId: ANDREY_STUDENT,
          userId: andrey.user.uuid,
          streamId: LOST_STREAM_ID,
        },
        { aggregateId: ANDREY_STUDENT },
      ),
    );
    await Bun.sleep(QUIET_MS);

    expect(
      world.api.journal.filter((call) => call.method === 'sendMessage'),
    ).toEqual([]);
    expect(withText(world.person(MENTOR_TG).lines(), FINISHED)).toEqual([]);
  });
});
