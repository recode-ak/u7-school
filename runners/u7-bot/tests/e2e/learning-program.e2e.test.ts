import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { type BridgePerson, BridgeWorld } from '../helpers/bridge-world';

// Программа модуля живёт в UI-модуле `learning`, а в карточку потока и обратно
// ведёт связь `viewStream` ↔ `viewProgram`. Права трёх аудиторий, тексты и
// идентификатор экрана в ссылке `/link` проверены в `frontend/learning` и
// `streams-catalog.e2e.test.ts`; здесь — то, что видно только на настоящей
// сборке: переход карточка → программа → карточка.

const GUEST_TG = 1001; // «Гость» — читатель каталога

const STREAM_TITLE = 'JS Core — Поток 2';
const STREAM_ROW = `🔵 ${STREAM_TITLE}`;
const PROGRAM_BUTTON = '📖 Программа модуля';
const TO_STREAM = '⬅️ К потоку';

const labelsOfLast = (person: BridgePerson) =>
  person
    .last()
    .keyboard.flat()
    .map((button) => button.text);

describe('E2E: программа модуля — UI-модуль `learning`', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('learning-program-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Человек открывает карточку потока 2 из каталога школы. */
  async function openCard(tg: number): Promise<BridgePerson> {
    const person = world.person(tg);
    await person.say('/start');
    await person.press('🏫 Школа');
    await person.press('📚 Потоки');
    await person.press(STREAM_ROW);
    return person;
  }

  test('гость: карточка → программа (проекты без статусов) → «К потоку» → карточка', async () => {
    const guest = await openCard(GUEST_TG);

    await guest.press(PROGRAM_BUTTON);
    expect(guest.last().text).toContain('Программа модуля');
    expect(labelsOfLast(guest)).toContain('1. Введение');

    await guest.press(TO_STREAM);
    expect(guest.last().text).toContain(STREAM_TITLE);
    expect(labelsOfLast(guest)).toContain(PROGRAM_BUTTON);
  });
});
