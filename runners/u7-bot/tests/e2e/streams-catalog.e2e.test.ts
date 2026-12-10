import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { type BotPerson, BotWorld } from '../helpers/bot-world';

// Каталог и карточка потоков в беседе. Пути: гость — школа → потоки →
// карточка → отзывы → «К потоку» → «Назад» до каталога (П); `/link` на
// карточке — та же карточка у другого человека (С, ссылка снаружи).
// Граница: тексты — снимки, ветки — код экрана. Экраны «Студенты», прогресс,
// сравнение — `frontend/streams` (`stream-students`, `stream-compare`) и
// `frontend/learning` (`study-progress`); здесь их не повторяем.

const GUEST_TG = 1001; // «Гость» — читатель каталога
const CANDIDATE_TG = 1002; // чужой человек, открывающий ссылку

const STREAM_TITLE = 'JS Core — Поток 2';
const STREAM_ROW = `🔵 ${STREAM_TITLE}`;
const ENROLLING_ROW = '🟡 JS Core — Поток 1';
/** Отзыв фикстур по потоку: автор Андрей, адресат ментор. */
const FIXTURE_REVIEW = 'Ментор давал понятную обратную связь по коду';
const LINK_PREFIX = 'start=';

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

// Программа модуля: ментор — карточка → «📖 Программа модуля» → проект →
// урок → шаг с телом → «След. шаг» → «Назад» до карточки (П). Что видят
// студент (выданные шаги) и гость (без тел) — `program-lesson.scode.test.ts`
// и UC шагов потока; здесь не повторяем.

const MENTOR_TG = 1004; // ментор `dev` потока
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
});
