import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { cp, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { BotChatLine } from 'dmg-ui/tg-bot/testing';
import { type BridgePerson, BridgeWorld } from './helpers/bridge-world';

// Р-20 трека dmg-ui-form: снимок беседы версии 1 с черновиком ввода (прод до
// мастера) читается текущим кодом; прерванный ввод сбрасывается фразой «Ввод
// прервался — начни заново.» один раз, на первом же сигнале беседы, дальше
// беседа работает как обычно. Черновик в снимках фикстур не встречается —
// ключ `draft` добавлен синтетически к снимку капсулы 0.5.0 (капсулу не
// правим). Читатель снимков и текст фразы покрыты в `dmg-ui`; здесь —
// хранилище и бот школы на настоящем файле.

const CAPSULE = join(import.meta.dir, 'fixtures', 'data-capsule');
const CAPSULE_CONVERSATIONS = 'conversations/open-school-bot';
const SCHOOL_TG = 1001;
const INTERRUPTED = 'Ввод прервался — начни заново.';
const CHOOSE = 'Выбери вариант.';

type TelegramSide = {
  readonly chats: Readonly<Record<string, readonly BotChatLine[]>>;
};

/** Черновик прежней версии: читатель отбрасывает его, не разбирая. */
const OLD_DRAFT = {
  field: 'key',
  value: 'старое-слово',
  address: { screen: 'openSchoolUi/streams/streamEnroll', params: {} },
};

const mentions = (person: BridgePerson, phrase: string): number =>
  person.lines().filter((line) => line.text.includes(phrase)).length;

describe('Р-20: снимок версии 1 с черновиком — «Ввод прервался — начни заново.»', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('snapshot-draft-compat');
    await cp(join(CAPSULE, 'db', CAPSULE_CONVERSATIONS), world.conversations, {
      recursive: true,
    });
    await cp(join(CAPSULE, 'db', 'bot'), join(world.dbDir, 'bot'), {
      recursive: true,
    });
    const files = await readdir(world.conversations);
    expect(files).toHaveLength(1);
    const file = join(world.conversations, files[0] as string);
    const snapshot = (await Bun.file(file).json()) as Record<string, unknown>;
    expect(snapshot.version).toBe(1);
    await Bun.write(file, JSON.stringify({ ...snapshot, draft: OLD_DRAFT }));

    const telegram = (await Bun.file(
      join(CAPSULE, 'telegram.json'),
    ).json()) as TelegramSide;
    for (const [chat, lines] of Object.entries(telegram.chats)) {
      for (const line of lines) {
        await world.api.sendMessage({
          chat_id: Number(chat),
          text: line.text,
          entities: line.entities,
          reply_markup: { inline_keyboard: line.keyboard },
        });
      }
    }
    world = await world.restart();
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('первый сигнал беседы — фраза о прерванном вводе, второй — без неё', async () => {
    const school = world.person(SCHOOL_TG);

    await school.say('привет');

    expect(mentions(school, INTERRUPTED)).toBe(1);

    await school.say('ещё раз');

    expect(mentions(school, INTERRUPTED)).toBe(1);
  });

  test('после фразы экран работает: «Назад» ведёт в хаб школы, фраза не повторяется', async () => {
    const school = world.person(SCHOOL_TG);
    await school.say('привет');
    expect(school.lines().some((line) => line.text === CHOOSE)).toBe(true);

    await school.press('Назад');

    expect(school.last().text).toContain('🏫');
    expect(mentions(school, INTERRUPTED)).toBe(1);
  });
});
