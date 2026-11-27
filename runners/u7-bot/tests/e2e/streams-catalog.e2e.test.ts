import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { type BridgePerson, BridgeWorld } from '../helpers/bridge-world';

// Каталог и карточка потоков на мосте перехода: от хаба школы до отзывов и
// обратно, выход «Студенты» в публичный список старого механизма, ссылка
// `/link` на экран. Экраны, права и тексты проверены в `frontend/streams`;
// здесь — проводка сборки и мост.

const GUEST_TG = 1001; // «Гость» — читатель каталога
const CANDIDATE_TG = 1002; // чужой человек, открывающий ссылку

const STREAM_TITLE = 'JS Core — Поток 2';
const STREAM_ROW = `🔵 ${STREAM_TITLE}`;
const ENROLLING_ROW = '🟡 JS Core — Поток 1';
/** Отзыв фикстур по потоку: автор Андрей, адресат ментор. */
const FIXTURE_REVIEW = 'Ментор давал понятную обратную связь по коду';
const ANCHOR = 'school/bridge';
const LINK_PREFIX = 'start=';

/** Подписи кнопок последнего сообщения человека. */
const labelsOfLast = (person: BridgePerson) =>
  person
    .last()
    .keyboard.flat()
    .map((button) => button.text);

/** Код ссылки из текста заметки `/link`: Telegram мог экранировать знаки. */
function linkCodeOf(text: string): string {
  const raw = text.split(LINK_PREFIX)[1] ?? '';
  return raw.replaceAll('\\', '').split(/\s/)[0] ?? '';
}

describe('E2E: каталог и карточка потоков на мосте', () => {
  let world: BridgeWorld;
  let guest: BridgePerson;

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-catalog-e2e');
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
    expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);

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
    expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
  });

  test('«👥 Студенты» карточки — публичный список потока старого механизма: путь mentor/monitor', async () => {
    await guest.press('📚 Потоки');
    await guest.press(STREAM_ROW);

    await guest.press('👥 Студенты');

    expect(guest.last().text).toContain('Студенты потока');
    expect(guest.last().text).toContain(STREAM_TITLE);
    expect(world.dialogOf(GUEST_TG)?.path).toBe('mentor/monitor');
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
