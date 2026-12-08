import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  GetStudentProgressUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import type { BotChatLine } from 'dmg-ui/tg-bot/testing';
import { type BotPerson, BotWorld } from '../helpers/bot-world';
import { waitUntil } from '../helpers/wait-until';

// Менторинг на `dmg-ui`: «Мои потоки» ментора → поток → «👥 Студенты»
// (карточка студента, «След. ▶️» к следующему) → «🎯 Итог»; итог и его смена —
// с подтверждением и сообщением студенту, после них карточка следующего
// студента; снятие — по решению ментора, с подтверждением и сообщением;
// «📜 История шагов» публична. Мир `core-education`: Алексей — ментор потока 2,
// Андрей учится в нём, Марина прошла модуль, Виктор — ментор другого потока,
// Ольга — организатор школы, Администратор — вне списка школы. Вход в
// «Мои потоки» — кнопка меню «🛠️ Менторинг».
// Права и состояния проверены в `frontend/mentoring`; здесь — путь человека,
// сообщения студентам и запись в домене. «Ничего не придёт» — по тишине
// `QUIET_MS`.

const MENTOR_TG = 1004; // «Алексей» — ментор потока 2
const ANDREY_TG = 1003; // «Андрей» — учится в потоке 2 (запись `f0f0…`)
const MARINA_TG = 1007; // «Марина» — прошла модуль потока 2 (запись `f1f1…`)
const OTHER_MENTOR_TG = 1009; // «Виктор» — ментор школы, потока 2 не ведёт
const ORGANIZER_TG = 1099; // «Ольга» — организатор школы
const ADMIN_TG = 1005; // «Администратор» — ADMIN вне списка школы

const STREAM_ID = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
const STREAM_TITLE = 'JS Core — Поток 2';
const ACTIVE_ROW = `🔵 ${STREAM_TITLE}`;
const ANDREY_RECORD = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0';
const MARINA_RECORD = 'f1f1f1f1-f1f1-f1f1-f1f1-f1f1f1f1f1f1';

/** Ожидание «ничего не придёт» — у подставного Telegram нет события «тишина». */
const QUIET_MS = 200;

const MENTORING = '🛠️ Менторинг';
const STUDENTS = '👥 Студенты';
const NEXT = 'След. ▶️';
const PROGRESS = '📊 Прогресс';
const OUTCOME = '🎯 Итог';
const HISTORY = '📜 История шагов';
const STUDY = '🎓 Моя учёба';
const MY_PROGRESS = '📊 Мой прогресс';
const ADVANCED = '✅ Пройден';
const NOT_ADVANCED = '🟡 Пройден, но не освоен';
const UNFINISHED = '❌ Не пройден';
const ABANDON = '⛔ Снять с учёбы';
const YES = 'Да';
/** Приглашение ментору к отзывам об ушедшем Андрее. */
const LEFT_INVITATION = 'Твой подопечный Андрей покинул обучение';
const NO = 'Нет';

const labelsOfLast = (person: BotPerson) =>
  person
    .last()
    .keyboard.flat()
    .map((button) => button.text);

const withText = (lines: readonly BotChatLine[], text: string) =>
  lines.filter((line) => line.text.includes(text));

describe('E2E: менторинг — «Мои потоки», итог, снятие, история шагов', () => {
  let world: BotWorld;
  let mentor: BotPerson;

  beforeEach(async () => {
    world = await BotWorld.create('mentoring-e2e');
    mentor = world.person(MENTOR_TG);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Запись студента после сценария — глазами ментора потока. */
  const studentRecord = async (studentId: string) => {
    const owner = await world.app.userByTelegramId(MENTOR_TG);
    return expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        GetStudentProgressUcDef.command({ studentId }),
        owner,
        testTrace(),
      ),
    ).student;
  };

  /** Экран «Мои потоки»: одно нажатие кнопки меню. */
  const toMyStreams = async (person: BotPerson) => {
    await person.say('/start');
    await person.press(MENTORING);
  };

  /** Карточка студента `name` потока 2: «Студенты», затем «След. ▶️», пока на карточке не он. */
  const openStudent = async (person: BotPerson, name: string) => {
    for (let step = 0; step < 5 && !person.last().text.includes(name); step++) {
      await person.press(NEXT);
    }
    expect(person.last().text).toContain(name);
  };

  /** Карточка студента `name` потока 2 — с экрана «Мои потоки»: поток, «Студенты», листание до имени. */
  const toStudentCard = async (person: BotPerson, name: string) => {
    await person.press(ACTIVE_ROW);
    await person.press(STUDENTS);
    await openStudent(person, name);
  };

  /** Карточка студента `name` потока 2 по публичному каталогу: школа → потоки → поток → «Студенты»; потока человек не ведёт. */
  const toStudentsFromCatalog = async (tg: number, name: string) => {
    const person = world.person(tg);
    await person.say('/start');
    await person.press('🏫 Школа');
    await person.press('📚 Потоки');
    await person.press(ACTIVE_ROW);
    await person.press(STUDENTS);
    await openStudent(person, name);
    return person;
  };

  /** Сообщений «ничего нового» студент не получил: тишина `QUIET_MS`. */
  const quiet = () => Bun.sleep(QUIET_MS);

  test('«Мои потоки» → поток → «Студенты» → «Итог»: три нажатия до итога первого студента, на экране итога четыре действия по словарю и возврат к студенту', async () => {
    await toMyStreams(mentor);
    expect(mentor.last().text).toContain('Мои потоки');
    expect(labelsOfLast(mentor)).toEqual(
      expect.arrayContaining([ACTIVE_ROW, '➕ Создать поток']),
    );
    const pressed: string[] = [];
    const press = async (label: string) => {
      pressed.push(label);
      await mentor.press(label);
    };

    await press(ACTIVE_ROW);
    await press(STUDENTS);
    expect(mentor.last().text).toContain('Андрей');
    await press(OUTCOME);

    expect(pressed).toHaveLength(3);
    expect(labelsOfLast(mentor)).toEqual(
      expect.arrayContaining([ADVANCED, NOT_ADVANCED, UNFINISHED, ABANDON]),
    );
    expect(labelsOfLast(mentor).some((l) => l.includes('К студенту'))).toBe(
      true,
    );
  });

  test('итог «Не пройден»: подтверждение со словами «получит сообщение», «Нет» ничего не меняет, «Да» — запись с итогом, карточка следующего студента, студенту ровно одно сообщение', async () => {
    const andrey = world.person(ANDREY_TG);
    await toMyStreams(mentor);
    await toStudentCard(mentor, 'Андрей');
    await mentor.press(OUTCOME);

    await mentor.press(UNFINISHED);

    expect(mentor.last().text).toContain('получит сообщение');
    expect(labelsOfLast(mentor)).toEqual(expect.arrayContaining([YES, NO]));
    await mentor.press(NO);
    expect((await studentRecord(ANDREY_RECORD)).status).toBe('active');
    expect(andrey.lines()).toEqual([]);

    await mentor.press(UNFINISHED);
    await mentor.press(YES);
    await waitUntil(() => andrey.lines().length > 0);
    await quiet();

    expect((await studentRecord(ANDREY_RECORD)).status).toBe('unfinished');
    expect(mentor.last().text).toContain('✅ Марина');
    expect(mentor.last().text).not.toContain('Андрей');
    expect(labelsOfLast(mentor)).toEqual(
      expect.arrayContaining([PROGRESS, OUTCOME]),
    );
    expect(andrey.lines()).toHaveLength(1);
  });

  test('смена итога (Марина по «След. ▶️», «пройден»): заголовок «Сменить итог» и «Сейчас», тот же комплект с подтверждением; студентке — сообщение «итог изменён»', async () => {
    const marina = world.person(MARINA_TG);
    await toMyStreams(mentor);
    await toStudentCard(mentor, 'Марина');
    await mentor.press(OUTCOME);

    expect(mentor.last().text).toContain('Сменить итог');
    expect(mentor.last().text).toContain('Сейчас:');

    await mentor.press(NOT_ADVANCED);

    expect(mentor.last().text).toContain('получит сообщение');
    await mentor.press(YES);
    await waitUntil(() => withText(marina.lines(), 'изменён').length > 0);
    await quiet();

    expect((await studentRecord(MARINA_RECORD)).status).toBe('not_advanced');
    expect(withText(marina.lines(), 'изменён')).toHaveLength(1);
    expect(mentor.last().text).toContain('Олег');
  });

  test('снятие: подтверждение «исключён из группы студентов и получит сообщение»; «Да» — запись закрыта, студенту «Ментор снял тебя с учёбы»', async () => {
    const andrey = world.person(ANDREY_TG);
    await toMyStreams(mentor);
    await toStudentCard(mentor, 'Андрей');
    await mentor.press(OUTCOME);

    await mentor.press(ABANDON);

    expect(mentor.last().text).toContain(
      'Студент будет исключён из группы студентов и получит сообщение.',
    );
    expect((await studentRecord(ANDREY_RECORD)).status).toBe('active');
    await mentor.press(YES);
    await waitUntil(
      () =>
        withText(andrey.lines(), 'Ментор снял тебя').length > 0 &&
        withText(mentor.lines(), LEFT_INVITATION).length > 0,
    );
    await quiet();

    expect((await studentRecord(ANDREY_RECORD)).status).toBe('abandoned');
    expect(withText(andrey.lines(), 'Ментор снял тебя')).toHaveLength(1);
    // Окно «ушёл» открыто, хотя у пары уже есть кампания «завершил»: ключ
    // кампании — с видом судьбы (Ф4, О-1). Приглашение приходит асинхронно
    // и может лечь после экрана — экран ищется мимо него.
    expect(withText(mentor.lines(), LEFT_INVITATION)).toHaveLength(1);
    const screen = mentor
      .lines()
      .findLast((line) => !line.text.includes(LEFT_INVITATION));
    expect(screen?.text).toContain('✅ Марина');
    expect(screen?.text).not.toContain('Андрей');
  });

  test('администратор вне списка школы: те же действия на чужом потоке', async () => {
    const admin = await toStudentsFromCatalog(ADMIN_TG, 'Андрей');

    await admin.press(OUTCOME);

    expect(labelsOfLast(admin)).toEqual(
      expect.arrayContaining([ADVANCED, NOT_ADVANCED, UNFINISHED, ABANDON]),
    );
  });

  test.each([
    ['организатор школы', ORGANIZER_TG],
    ['ментор другого потока', OTHER_MENTOR_TG],
  ])(
    '%s: на карточке студента «Итога» нет, а «История шагов» есть',
    async (_, tg) => {
      const person = await toStudentsFromCatalog(tg, 'Андрей');

      expect(labelsOfLast(person)).not.toContain(OUTCOME);
      expect(labelsOfLast(person)).toContain(HISTORY);
    },
  );

  test('история шагов публична: ментор и сам студент видят одну историю — выдан, ещё не пройден', async () => {
    await toMyStreams(mentor);
    await toStudentCard(mentor, 'Андрей');
    await mentor.press(HISTORY);
    const andrey = world.person(ANDREY_TG);
    await andrey.say('/start');
    await andrey.press(STUDY);
    await andrey.press(MY_PROGRESS);

    await andrey.press(HISTORY);

    expect(mentor.last().text).toContain('ещё не пройден');
    expect(andrey.last().text).toContain('ещё не пройден');
    expect(labelsOfLast(andrey).some((l) => l.includes('К студенту'))).toBe(
      true,
    );
    expect(labelsOfLast(andrey)).not.toContain(ABANDON);
    expect(labelsOfLast(mentor)).not.toContain(ABANDON);
  });
});
