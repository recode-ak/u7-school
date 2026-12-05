import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { type BridgePerson, BridgeWorld } from '../helpers/bridge-world';

// Прохождение шага на настоящей сборке: студент Андрей (поток 2, один
// выданный шаг) открывает программу, идёт на текущий шаг кнопкой корня,
// отмечает его «✅ Выполнено» и получает следующий шаг; у ментора кнопки
// прохождения нет. Права, переходы по уровням и тексты проверены в
// `frontend/learning`; здесь — проводка: карточка потока → программа → шаг →
// действие `complete` → `completeStep` домена → следующий экран.

const MENTOR_TG = 1004; // ментор `dev` потока 2
const STUDENT_TG = 1003; // Андрей: студент потока 2 с одним выданным шагом
const STUDENT_ID = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0'; // его запись в потоке 2
const STREAM_ID = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1'; // «JS Core — Поток 2»
const STREAM_ROW = '🔵 JS Core — Поток 2';
const PROGRAM_BUTTON = '📖 Программа модуля';
const COMPLETE = '✅ Выполнено';
const TO_CURRENT = '▶️ К текущему шагу';
const TO_LESSON = '📖 К уроку';
const START = '▶️ Начать занятие';
const END_SESSION = '⏹ Завершить занятие';
const NEXT_LESSON = '▶️ Следующий урок';
const PREV = '◀️ Пред. шаг';
const NUMBERED = /^\d+\. /;
const FIRST_STEP_BODY = 'рекомендуется объявлять переменные через const';
const SECOND_STEP_BODY = 'Язык JavaScript имеет динамическую типизацию';

const labelsOfLast = (person: BridgePerson) =>
  person
    .last()
    .keyboard.flat()
    .map((button) => button.text);

/** Нажать первую кнопку последнего сообщения, чья подпись подходит под шаблон. */
async function pressMatching(
  person: BridgePerson,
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

describe('E2E: прохождение шага на мосте', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('learning-step-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Человек открывает программу потока 2 с карточки потока. */
  async function openProgram(tg: number): Promise<BridgePerson> {
    const person = world.person(tg);
    await person.say('/start');
    await person.press('🏫 Школа');
    await person.press('📚 Потоки');
    await person.press(STREAM_ROW);
    await person.press(PROGRAM_BUTTON);
    return person;
  }

  test('студент: шаг без занятия — «Начать занятие»; затем «Выполнено» → следующий шаг; «К уроку» и «Пред. шаг» на текущем шаге нет', async () => {
    const student = await openProgram(STUDENT_TG);

    expect(labelsOfLast(student)).toContain(TO_CURRENT);
    await student.press(TO_CURRENT);
    expect(student.last().text).toContain(FIRST_STEP_BODY);
    expect(student.last().text).toContain('▶️ В процессе');
    expect(labelsOfLast(student)).toContain(START);
    expect(labelsOfLast(student)).not.toContain(COMPLETE);
    expect(labelsOfLast(student)).not.toContain(TO_LESSON);
    expect(labelsOfLast(student)).not.toContain(PREV);

    await student.press(START);
    expect(student.last().text).toContain(FIRST_STEP_BODY);
    expect(labelsOfLast(student)).toContain(COMPLETE);
    expect(labelsOfLast(student)).toContain(END_SESSION);
    expect(labelsOfLast(student)).not.toContain(START);

    await student.press(COMPLETE);

    expect(student.last().text).toContain(SECOND_STEP_BODY);
    expect(labelsOfLast(student)).toContain(COMPLETE);
    expect(labelsOfLast(student)).toContain(END_SESSION);
    expect(labelsOfLast(student)).not.toContain(TO_LESSON);
    expect(labelsOfLast(student)).not.toContain(PREV);
  });

  test('студент: пройденный шаг — «Пройден», «Выполнено» нет, «К текущему шагу» ведёт вперёд', async () => {
    const student = await openProgram(STUDENT_TG);
    await student.press(TO_CURRENT);
    await student.press(START);
    await student.press(COMPLETE);

    await student.press('Назад');
    await pressMatching(student, /^1\. Введение/);
    await pressMatching(student, /^1\. Переменные и типы/);
    expect(
      labelsOfLast(student).filter((text) => NUMBERED.test(text)),
    ).toHaveLength(2);
    await pressMatching(student, NUMBERED);

    expect(student.last().text).toContain('✅ Пройден');
    expect(labelsOfLast(student)).not.toContain(COMPLETE);
    expect(labelsOfLast(student)).toContain(TO_CURRENT);
  });

  test('студент: последний шаг урока — «Следующий урок» и «Завершить занятие»; завершение занятия ведёт в хаб', async () => {
    const student = await openProgram(STUDENT_TG);
    await student.press(TO_CURRENT);
    await student.press(START);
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
