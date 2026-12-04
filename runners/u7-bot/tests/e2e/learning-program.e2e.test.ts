import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { readFile } from 'node:fs/promises';
import { OPEN_SCHOOL_BOT_LINKS } from '../../src/ui/open-school-bot.const';
import { type BridgePerson, BridgeWorld } from '../helpers/bridge-world';

// Программа модуля живёт в UI-модуле `learning`, а в карточку потока и обратно
// ведёт связь `viewStream` ↔ `viewProgram`. Права трёх аудиторий и тексты
// проверены в `frontend/learning` и `streams-catalog.e2e.test.ts`; здесь — то,
// что видно только на настоящей сборке: переход карточка → программа →
// карточка и идентификатор экрана в ссылке `/link` (экран принадлежит модулю
// `learning`, а не `streams`).

const GUEST_TG = 1001; // «Гость» — читатель каталога
const STUDENT_TG = 1003; // Андрей: студент потока 2 с одним выданным шагом
const MENTOR_TG = 1004; // ментор потока 2

const STREAM_TITLE = 'JS Core — Поток 2';
const STREAM_ROW = `🔵 ${STREAM_TITLE}`;
const PROGRAM_BUTTON = '📖 Программа модуля';
const TO_STREAM = '⬅️ К потоку';
const PROGRAM_SCREEN = 'openSchoolUi/learning/streamProgram';
const LINK_PREFIX = 'start=';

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

  /** Экран из файла ссылки, созданной командой `/link` на текущем экране. */
  async function linkedScreen(person: BridgePerson): Promise<string> {
    await person.say('/link');
    const code = linkCodeOf(person.last().text);
    const file = `${world.dbDir}/${OPEN_SCHOOL_BOT_LINKS}/${code}.json`;
    return (JSON.parse(await readFile(file, 'utf8')) as { screen: string })
      .screen;
  }

  test('гость: карточка → программа (проекты без статусов) → «К потоку» → карточка', async () => {
    const guest = await openCard(GUEST_TG);

    await guest.press(PROGRAM_BUTTON);
    expect(guest.last().text).toContain('Программа модуля');
    expect(labelsOfLast(guest)).toContain('1. Введение');
    expect(await linkedScreen(guest)).toBe(PROGRAM_SCREEN);

    await guest.press(TO_STREAM);
    expect(guest.last().text).toContain(STREAM_TITLE);
    expect(labelsOfLast(guest)).toContain(PROGRAM_BUTTON);
  });

  test('студент потока: в корне программы — статусы и счёт «пройдено/всего», экран — модуля `learning`', async () => {
    const student = await openCard(STUDENT_TG);

    await student.press(PROGRAM_BUTTON);

    expect(
      labelsOfLast(student).some((text) =>
        /^1\. Введение \(\d+\/\d+\)$/.test(text),
      ),
    ).toBe(true);
    expect(await linkedScreen(student)).toBe(PROGRAM_SCREEN);
  });

  test('ментор потока: программа с числом уроков, экран — модуля `learning`', async () => {
    const mentor = await openCard(MENTOR_TG);

    await mentor.press(PROGRAM_BUTTON);

    expect(mentor.last().text).toContain('(2 урока)');
    expect(await linkedScreen(mentor)).toBe(PROGRAM_SCREEN);
  });
});
