import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { type BotPerson, BotWorld } from '../helpers/bot-world';

// Прохождение шага на настоящей сборке: студент Андрей (поток 2, один
// выданный шаг) читает программу — текущий шаг кнопкой корня, с навигацией и
// без занятия (программа — только материал); занятие начинает в хабе
// «🎓 Моя учёба», отмечает шаг «✅ Выполнено» и получает следующий шаг в
// занятии. Права, переходы по уровням и тексты проверены в
// `frontend/learning`; здесь — проводка: карточка потока → программа → шаг
// программы; меню → хаб → «Начать занятие» → шаг занятия → `completeStep`
// домена → следующий экран.

const MENTOR_TG = 1004; // ментор `dev` потока 2
const STUDENT_TG = 1003; // Андрей: студент потока 2 с одним выданным шагом
const STUDENT_ID = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0'; // его запись в потоке 2
const STREAM_ID = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1'; // «JS Core — Поток 2»
const STREAM_ROW = '🔵 JS Core — Поток 2';
const PROGRAM_BUTTON = '📖 Программа модуля';
const COMPLETE = '✅ Выполнено';
const TO_CURRENT = '▶️ К текущему шагу';
const TO_LESSON = '📖 К уроку';
const STUDY = '🎓 Моя учёба';
const START = '▶️ Начать занятие';
const END_SESSION = '⏹ Завершить занятие';
const NEXT_LESSON = '▶️ Следующий урок';
const PREV = '◀️ Пред. шаг';
const NUMBERED = /^\d+\. /;
const FIRST_STEP_BODY = 'рекомендуется объявлять переменные через const';
const SECOND_STEP_BODY = 'Язык JavaScript имеет динамическую типизацию';

const labelsOfLast = (person: BotPerson) =>
  person
    .last()
    .keyboard.flat()
    .map((button) => button.text);

/** Нажать первую кнопку последнего сообщения, чья подпись подходит под шаблон. */
async function pressMatching(
  person: BotPerson,
  pattern: RegExp,
): Promise<void> {
  const label = labelsOfLast(person).find((text) => pattern.test(text));
  if (label === undefined) {
    throw new Error(
      `нет кнопки по шаблону ${pattern}: ${labelsOfLast(person)}`,
    );
  }
  await person.press(label);
}

describe('E2E: прохождение шага', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('learning-step-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Человек открывает программу потока 2 с карточки потока. */
  async function openProgram(tg: number): Promise<BotPerson> {
    const person = world.person(tg);
    await person.say('/start');
    await person.press('🏫 Школа');
    await person.press('📚 Потоки');
    await person.press(STREAM_ROW);
    await person.press(PROGRAM_BUTTON);
    return person;
  }

  /** Человек начинает занятие из хаба: меню → «🎓 Моя учёба» → «Начать занятие». */
  async function startSession(tg: number): Promise<BotPerson> {
    const person = world.person(tg);
    await person.say('/start');
    await person.press(STUDY);
    await person.press(START);
    return person;
  }

  test('студент: шаг программы — только материал: «К текущему шагу» с навигацией, без «Начать занятие» и «Выполнено»', async () => {
    const student = await openProgram(STUDENT_TG);

    expect(labelsOfLast(student)).toContain(TO_CURRENT);
    await student.press(TO_CURRENT);

    expect(student.last().text).toContain(FIRST_STEP_BODY);
    expect(student.last().text).toContain('▶️ В процессе');
    expect(labelsOfLast(student)).toContain(TO_LESSON);
    expect(labelsOfLast(student)).not.toContain(START);
    expect(labelsOfLast(student)).not.toContain(COMPLETE);
  });

  test('студент: занятие из хаба — шаг только с «Выполнено» и «Завершить занятие»; отметка ведёт на следующий шаг', async () => {
    const student = await startSession(STUDENT_TG);

    expect(student.last().text).toContain('🎓 Занятие');
    expect(student.last().text).toContain(FIRST_STEP_BODY);
    expect(labelsOfLast(student)).toEqual([COMPLETE, END_SESSION, 'Назад']);

    await student.press(COMPLETE);

    expect(student.last().text).toContain(SECOND_STEP_BODY);
    expect(labelsOfLast(student)).toEqual([COMPLETE, END_SESSION, 'Назад']);
  });

  test('студент: «Выполнено» — следующий шаг и итог урока новыми сообщениями; прошлые остаются в беседе без кнопок, с отметкой нажатого (D-UI-52)', async () => {
    const student = await startSession(STUDENT_TG);
    const first = student.last();

    await student.press(COMPLETE);

    const second = student.last();
    expect(second.message_id).not.toBe(first.message_id);
    expect(second.text).toContain(SECOND_STEP_BODY);
    const kept = student.lines().find((l) => l.message_id === first.message_id);
    expect(kept?.text).toContain(FIRST_STEP_BODY);
    expect(kept?.text).toContain(COMPLETE);
    expect(kept?.keyboard.flat()).toEqual([]);

    await student.press(COMPLETE);
    const done = student.last();
    expect(done.message_id).not.toBe(second.message_id);
    expect(done.text).toContain('Урок «Переменные и типы» пройден');

    await student.press(NEXT_LESSON);
    expect(student.last().message_id).not.toBe(done.message_id);
    expect(
      student.lines().find((l) => l.message_id === done.message_id)?.text,
    ).toContain('Урок «Переменные и типы» пройден');
  });

  test('студент: после отметки в занятии программа показывает пройденный шаг с навигацией, «К текущему шагу» и «К уроку»', async () => {
    await startSession(STUDENT_TG);
    await world.person(STUDENT_TG).press(COMPLETE);
    const student = await openProgram(STUDENT_TG);
    await student.press(TO_CURRENT);
    expect(student.last().text).toContain(SECOND_STEP_BODY);

    await student.press(PREV);

    expect(student.last().text).toContain(FIRST_STEP_BODY);
    expect(student.last().text).toContain('✅ Пройден');
    expect(labelsOfLast(student)).not.toContain(COMPLETE);
    expect(labelsOfLast(student)).toContain(TO_CURRENT);
    expect(labelsOfLast(student)).toContain(TO_LESSON);

    await student.press(TO_LESSON);
    expect(
      labelsOfLast(student).filter((text) => NUMBERED.test(text)),
    ).toHaveLength(2);
  });

  test('студент: последний шаг урока — «Следующий урок» и «Завершить занятие»; завершение занятия ведёт в хаб', async () => {
    const student = await startSession(STUDENT_TG);
    await student.press(COMPLETE);
    await student.press(COMPLETE);
    expect(student.last().text).toContain('Урок «Переменные и типы» пройден');
    expect(labelsOfLast(student)).toContain(NEXT_LESSON);
    expect(labelsOfLast(student)).toContain(END_SESSION);

    await student.press(END_SESSION);

    expect(student.last().text).toContain('🎓 Моя учёба');
    expect(student.last().text).toContain('Последнее занятие');
    expect(student.last().text).toContain('пройдено шагов: 2');
    expect(labelsOfLast(student)).toContain(START);
  });

  test('ментор: на карточке шага «Выполнено» и «К текущему шагу» нет', async () => {
    const mentor = await openProgram(MENTOR_TG);
    await pressMatching(mentor, /^1\. Введение$/);
    await pressMatching(mentor, /^1\. Переменные и типы$/);
    await pressMatching(mentor, NUMBERED);

    expect(mentor.last().text).toContain(FIRST_STEP_BODY);
    expect(labelsOfLast(mentor)).not.toContain(COMPLETE);
    expect(labelsOfLast(mentor)).not.toContain(TO_CURRENT);
    expect(labelsOfLast(mentor)).toContain(TO_LESSON);
  });
});
