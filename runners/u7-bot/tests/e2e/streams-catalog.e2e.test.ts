import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { type BotPerson, BotWorld } from '../helpers/bot-world';

// Каталог и карточка потоков в беседе: от хаба школы до отзывов и
// обратно, «Студенты» — публичная карточка беседы: метрики потока и один
// студент, листание, переход в его прогресс и сравнение всех, ссылка `/link`
// на экран. Экраны, права и тексты проверены в `frontend/streams`;
// здесь — проводка сборки.

const GUEST_TG = 1001; // «Гость» — читатель каталога
const CANDIDATE_TG = 1002; // чужой человек, открывающий ссылку

const STREAM_TITLE = 'JS Core — Поток 2';
const STREAM_ROW = `🔵 ${STREAM_TITLE}`;
const ENROLLING_ROW = '🟡 JS Core — Поток 1';
/** Отзыв фикстур по потоку: автор Андрей, адресат ментор. */
const FIXTURE_REVIEW = 'Ментор давал понятную обратную связь по коду';
const LINK_PREFIX = 'start=';
const COMPLETED_TOGGLE = '🟢 Вкл. завершённые';
const ARCHIVED_TOGGLE = '⚫ Вкл. архивированные';
const DONE_TITLE = 'JS Core — Поток 3';

/** Подписи кнопок последнего сообщения человека. */
const labelsOfLast = (person: BotPerson) =>
  person
    .last()
    .keyboard.flat()
    .map((button) => button.text);

/** Код ссылки из текста заметки `/link`: Telegram мог экранировать знаки. */
function linkCodeOf(text: string): string {
  const raw = text.split(LINK_PREFIX)[1] ?? '';
  return raw.replaceAll('\\', '').split(/\s/)[0] ?? '';
}

describe('E2E: каталог и карточка потоков', () => {
  let world: BotWorld;
  let guest: BotPerson;

  beforeEach(async () => {
    world = await BotWorld.create('streams-catalog-e2e');
    guest = world.person(GUEST_TG);
    await guest.say('/start');
    await guest.press('🏫 Школа');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('сквозной: школа → потоки → карточка → отзывы → «К потоку» → «Назад» — каталог', async () => {
    await guest.press('📚 Потоки');
    expect(labelsOfLast(guest)).toContain(ENROLLING_ROW);
    expect(labelsOfLast(guest)).toContain(STREAM_ROW);

    await guest.press(STREAM_ROW);
    expect(guest.last().text).toContain(STREAM_TITLE);
    expect(labelsOfLast(guest)).toContain('💬 Отзывы');

    await guest.press('💬 Отзывы');
    expect(guest.last().text).toContain(FIXTURE_REVIEW);
    expect(labelsOfLast(guest)).toContain('⬅️ К потоку');

    await guest.press('⬅️ К потоку');
    expect(guest.last().text).toContain(STREAM_TITLE);
    expect(labelsOfLast(guest)).toContain('👥 Студенты');

    await guest.press('Назад');
    expect(labelsOfLast(guest)).toContain(STREAM_ROW);
  });

  test('каталог: тумблеры завершённых и архивных; «Вкл. завершённые» добавляет завершённые потоки и сам исчезает', async () => {
    await guest.press('📚 Потоки');
    const closed = (labels: string[]) =>
      labels.some((label) => label.endsWith(DONE_TITLE));
    expect(labelsOfLast(guest)).toEqual(
      expect.arrayContaining([COMPLETED_TOGGLE, ARCHIVED_TOGGLE]),
    );
    expect(closed(labelsOfLast(guest))).toBe(false);

    await guest.press(COMPLETED_TOGGLE);

    expect(closed(labelsOfLast(guest))).toBe(true);
    expect(labelsOfLast(guest)).not.toContain(COMPLETED_TOGGLE);
    expect(labelsOfLast(guest)).toContain(ARCHIVED_TOGGLE);
  });

  test('«👥 Студенты» карточки — карточка студентов беседы: шапка, сводка, первый студент и «i/N»; кнопок на студентов нет, «Итога» нет', async () => {
    await guest.press('📚 Потоки');
    await guest.press(STREAM_ROW);

    await guest.press('👥 Студенты');

    expect(guest.last().text).toContain(`👥 Студенты — «${STREAM_TITLE}»`);
    expect(guest.last().text).toContain('Студентов 3, учатся 1, выбыли 0');
    expect(guest.last().text).toContain('Андрей');
    expect(guest.last().text).toContain('1/3');
    const labels = labelsOfLast(guest);
    expect(labels).toEqual(
      expect.arrayContaining([
        '📊 Прогресс',
        '📜 История шагов',
        '📋 Сравнить всех',
        'След. ▶️',
        '⬅️ К потоку',
      ]),
    );
    expect(labels).not.toContain('🎯 Итог');
    expect(labels).not.toContain('◀️ Пред.');
    expect(labels).not.toContain('🚪 Показать выбывших');
    expect(labels.some((label) => /— \d+%$/.test(label))).toBe(false);
  });

  test('«📊 Прогресс» карточки — прогресс этого студента', async () => {
    await guest.press('📚 Потоки');
    await guest.press(STREAM_ROW);
    await guest.press('👥 Студенты');

    await guest.press('📊 Прогресс');

    expect(guest.last().text).toContain('Прогресс');
    expect(guest.last().text).toContain('Андрей');
    expect(guest.last().text).toContain(STREAM_TITLE);
  });

  test('«📋 Сравнить всех» карточки — открывает сравнение: таблица текстом по всем студентам', async () => {
    await guest.press('📚 Потоки');
    await guest.press(STREAM_ROW);
    await guest.press('👥 Студенты');

    await guest.press('📋 Сравнить всех');

    expect(guest.last().text).toMatch(/✅ Марина — \d+%/);
    expect(guest.last().text).toMatch(/🟡 Олег — \d+%/);
  });

  test('/link на карточке — ссылка; у другого человека та же карточка', async () => {
    await guest.press('📚 Потоки');
    await guest.press(STREAM_ROW);

    await guest.say('/link');
    const code = linkCodeOf(guest.last().text);
    expect(code).toHaveLength(22);
    const candidate = world.person(CANDIDATE_TG);
    await candidate.say(`/start ${code}`);

    expect(candidate.last().text).toContain(STREAM_TITLE);
    expect(labelsOfLast(candidate)).toContain('💬 Отзывы');
  });
});

// Программа модуля: карточка → «📖 Программа модуля» → проект → урок → шаг →
// «Назад» до карточки, для трёх аудиторий потока «JS Core — Поток 2»: ментор
// и гость видят все шаги (гость — без тел), студент — только выданные.

const MENTOR_TG = 1004; // ментор `dev` потока
const STUDENT_TG = 1003; // Андрей: студент потока 2 с одним выданным шагом
const PROGRAM_BUTTON = '📖 Программа модуля';
const NUMBERED = /^\d+\. /;
const FIRST_STEP_BODY = 'рекомендуется объявлять переменные через const';
const SECOND_STEP_BODY = 'Язык JavaScript имеет динамическую типизацию';

/** Нажать первую кнопку последнего сообщения, чья подпись подходит под шаблон. */
async function pressMatching(
  person: BotPerson,
  pattern: RegExp,
): Promise<string> {
  const label = labelsOfLast(person).find((text) => pattern.test(text));
  if (label === undefined) {
    throw new Error(
      `нет кнопки по шаблону ${pattern}: ${labelsOfLast(person)}`,
    );
  }
  await person.press(label);
  return label;
}

describe('E2E: программа модуля', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('streams-program-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Человек открывает карточку потока 2 из каталога школы. */
  async function openCard(tg: number): Promise<BotPerson> {
    const person = world.person(tg);
    await person.say('/start');
    await person.press('🏫 Школа');
    await person.press('📚 Потоки');
    await person.press(STREAM_ROW);
    return person;
  }

  test('ментор: программа → проект → урок → шаг с телом → «Назад» до карточки', async () => {
    const mentor = await openCard(MENTOR_TG);

    await mentor.press(PROGRAM_BUTTON);
    expect(mentor.last().text).toContain('Программа модуля');
    expect(mentor.last().text).toContain('(2 урока)');

    await pressMatching(mentor, /^1\. Введение$/);
    expect(mentor.last().text).toContain('Введение');
    expect(labelsOfLast(mentor)).toContain('1. Переменные и типы');

    await pressMatching(mentor, /^1\. Переменные и типы$/);
    expect(
      labelsOfLast(mentor).filter((text) => NUMBERED.test(text)),
    ).toHaveLength(2);

    await pressMatching(mentor, NUMBERED);
    expect(mentor.last().text).toContain(FIRST_STEP_BODY);
    expect(labelsOfLast(mentor)).toContain('След. шаг ▶️');

    await mentor.press('След. шаг ▶️');
    expect(mentor.last().text).toContain(SECOND_STEP_BODY);

    for (const _ of ['шаг', 'урок', 'проект', 'программа']) {
      await mentor.press('Назад');
    }
    expect(mentor.last().text).toContain(STREAM_TITLE);
    expect(labelsOfLast(mentor)).toContain(PROGRAM_BUTTON);
  });

  test('студент потока: статусы и (c/t), кнопка выданного шага; закрытого шага кнопки нет', async () => {
    const student = await openCard(STUDENT_TG);

    await student.press(PROGRAM_BUTTON);
    expect(
      labelsOfLast(student).some((text) =>
        /^1\. Введение \(\d+\/\d+\)$/.test(text),
      ),
    ).toBe(true);
    expect(student.last().text).not.toContain('(2 урока)');

    await pressMatching(student, /^1\. Введение/);
    await pressMatching(student, /^1\. Переменные и типы/);

    const stepButtons = labelsOfLast(student).filter((text) =>
      NUMBERED.test(text),
    );
    expect(stepButtons).toHaveLength(1);
    expect(student.last().text).toContain('🔒');
    expect(student.last().text).toContain('Примитивные типы данных');

    await pressMatching(student, NUMBERED);
    expect(student.last().text).toContain(FIRST_STEP_BODY);
    expect(labelsOfLast(student)).not.toContain('След. шаг ▶️');
    expect(student.last().text).not.toContain(SECOND_STEP_BODY);
  });

  test('гость: проекты и уроки видны, шаги — «Шаг N» без кнопок и без тел', async () => {
    const guest = await openCard(GUEST_TG);

    await guest.press(PROGRAM_BUTTON);
    await pressMatching(guest, /^1\. Введение$/);
    await pressMatching(guest, /^1\. Переменные и типы$/);

    expect(guest.last().text).toContain('Шаг 1');
    expect(guest.last().text).toContain('Шаг 2');
    expect(guest.last().text).not.toContain(FIRST_STEP_BODY);
    expect(labelsOfLast(guest).filter((text) => NUMBERED.test(text))).toEqual(
      [],
    );
  });
});
