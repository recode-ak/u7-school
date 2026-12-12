import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import type { BotChatLine } from 'dmg-ui/tg-bot/testing';
import { DEV_PERSONAS } from '../../scripts/dev-persona';
import { type BotPerson, BotWorld } from '../helpers/bot-world';

// Dev-режим «театр одного актёра» на боевой сборке бота:
// - С (dev-персона): апдейты dev-чата получают автора и чат текущей персоны,
//   ответы беседы — в dev-чат, беседа ведётся от персоны;
// - С (порядок апдейтов): `/persona` ждёт, пока беседа того же чата ответит.
// Граница: тексты — снимки, ветки — код; команды панели (`/persona`, список
// ролей), подмена в группах,
// `/log_level` по персоне — `runners/u7-bot/scripts/dev-persona.test.ts`,
// `src/ui/update-dispatcher.test.ts`, `src/infra/log-level-command.test.ts`.

const DEV_TG = 999_111;
const HUB_TITLE = `🏫 ${TEST_SCHOOL.name}`;
const MENU_HINT = 'Здесь — школа, курсы и учёба. Выбери раздел.';

/** Персона по ключу фикстурного мира. */
const personaOf = (key: string): number => {
  const found = DEV_PERSONAS.find((persona) => persona.key === key);
  if (found === undefined) throw new Error(`нет персоны ${key}`);
  return found.telegramId;
};

/** `/start` и «🏫 Школа» меню беседы; возвращает меню до нажатия. */
async function enterSchool(person: BotPerson): Promise<BotChatLine> {
  await person.say('/start');
  const menu = person.last();
  await person.press('🏫 Школа');
  return menu;
}

describe('dev-чат: подмена личности и команды панели', () => {
  let world: BotWorld;
  let dev: BotPerson;

  beforeEach(async () => {
    world = await BotWorld.create('dev-persona', { dev: DEV_TG });
    dev = world.person(DEV_TG);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('персона по умолчанию: хаб и меню беседы — в dev-чате, беседа ведётся по персоне', async () => {
    const persona = personaOf('dev');

    await enterSchool(dev);
    expect(dev.last().text).toContain(HUB_TITLE);
    await dev.press('↩️ Главное меню');

    expect(dev.last().text).toContain(MENU_HINT);
    expect(world.person(persona).lines()).toEqual([]);
    const file = createHash('sha256').update(String(persona)).digest('hex');
    expect(existsSync(join(world.conversations, `${file}.json`))).toBe(true);
  });

  test('порядок: /persona ждёт, пока беседа того же чата ответит на нажатие', async () => {
    await enterSchool(dev);
    const held = await dev.pressHeld('💬 Отзывы');

    const switching = dev.say('/persona marina');
    held.release();
    await Promise.all([held.done, switching]);

    const journal = world.api.journal;
    const answered = journal.findLastIndex(
      (c) => c.method === 'answerCallbackQuery',
    );
    const switched = journal.findIndex(
      (c) =>
        c.method === 'sendMessage' &&
        c.params.chat_id === DEV_TG &&
        c.params.text.includes('Теперь ты — Марина'),
    );
    expect(switched).toBeGreaterThan(answered);
  });
});
