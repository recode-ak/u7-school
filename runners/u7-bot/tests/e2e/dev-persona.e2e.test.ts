import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import type { BotChatLine } from 'dmg-ui/tg-bot/testing';
import { DEV_PERSONAS } from '../../scripts/dev-persona';
import { type BotPerson, BotWorld } from '../helpers/bot-world';

// Dev-режим «театр одного актёра» на боевой сборке бота: апдейты dev-чата
// получают автора и чат текущей персоны, `/persona` отвечает в реальный dev-чат
// и беседе не доходит, `/log_level` решает персона, а не реальный аккаунт.
// Порядок апдейтов одного чата сохраняется, чужие чаты друг друга не ждут.

const DEV_TG = 999_111;
/** Не персона dev-мира: ответы ему идут в его чат, а не в dev-чат. */
const OTHER = 1006;
const ADMIN_TG = 424_242_007;
const COMMUNITY = TEST_SCHOOL.communityGroup.id;
const HUB_TITLE = `🏫 ${TEST_SCHOOL.name}`;
const MENU_HINT = 'Здесь — школа, курсы и учёба. Выбери раздел.';
/** Потолок ожидания ответа другого чата: дольше — значит, он ждёт чужую очередь. */
const OTHER_CHAT_LIMIT_MS = 2000;
const CHANGED = '✅ Уровень логирования изменён на: debug';

/** Персона по ключу фикстурного мира. */
const personaOf = (key: string): number => {
  const found = DEV_PERSONAS.find((persona) => persona.key === key);
  if (found === undefined) throw new Error(`нет персоны ${key}`);
  return found.telegramId;
};

/** Сообщения, которые бот отправил в Telegram (любому чату). */
const sentMessages = (world: BotWorld) =>
  world.api.journal.filter((call) => call.method === 'sendMessage');

/** Записи лога об изменении уровня: их пишет только команда админа. */
const levelChanges = (world: BotWorld) =>
  world.logger.records.filter((record) => record.source === 'log_level');

/** Тексты сообщений чата. */
const textsOf = (person: BotPerson) => person.lines().map((l) => l.text);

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

  test('/persona <ключ>: ответ в dev-чат, беседа персоны не тронута; следующие сообщения — от новой роли', async () => {
    const marina = personaOf('marina');

    await dev.say('/persona marina');

    expect(textsOf(dev)).toHaveLength(1);
    expect(dev.last().text).toContain('Теперь ты — Марина');
    const file = createHash('sha256').update(String(marina)).digest('hex');
    expect(existsSync(join(world.conversations, `${file}.json`))).toBe(false);

    await dev.say('/start');

    expect(dev.last().text).toContain('Привет, Марина!');
    expect(existsSync(join(world.conversations, `${file}.json`))).toBe(true);
  });

  test('/persona без аргумента — список ролей в dev-чат, беседе не доходит', async () => {
    await dev.say('/persona');

    expect(textsOf(dev)).toHaveLength(1);
    expect(dev.last().text).toContain('Текущая роль: ');
    expect(dev.last().text).toContain('/persona marina');
  });

  test('вступление dev в группу сообщества — без подмены: реальный аккаунт стал подписчиком, роли персоны не тронуты', async () => {
    await world.receive(world.updates.joined(COMMUNITY, DEV_TG, DEV_TG));

    const real = (await world.app.userByTelegramId(DEV_TG)).user.view();
    expect(real.roles).toEqual(['GUEST', 'SUBSCRIBER']);
    const persona = (
      await world.app.userByTelegramId(personaOf('dev'))
    ).user.view();
    expect(persona.roles).not.toContain('SUBSCRIBER');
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

  test('порядок: другой чат отвечает, пока беседа dev-чата задержана', async () => {
    await enterSchool(dev);
    const held = await dev.pressHeld('💬 Отзывы');

    const answered = world.api.reached((journal) =>
      journal.some(
        (call) =>
          call.method === 'sendMessage' && call.params.chat_id === OTHER,
      ),
    );
    await world.send(world.updates.text(OTHER, '/start'));
    const verdict = await Promise.race([
      answered.then(() => 'ответил'),
      Bun.sleep(OTHER_CHAT_LIMIT_MS).then(() => 'ждёт'),
    ]);
    const answeredWhileHeld = world.person(OTHER).lines().length;
    held.release();
    await held.done;

    expect(verdict).toBe('ответил');
    expect(answeredWhileHeld).toBeGreaterThan(0);
  });
});

describe('/log_level на стенде dev: решает персона', () => {
  let world: BotWorld;
  let dev: BotPerson;

  afterEach(async () => {
    await world.cleanup();
  });

  const start = async (adminTelegramIds: readonly number[]) => {
    world = await BotWorld.create('log-level-dev', {
      dev: DEV_TG,
      adminTelegramIds,
    });
    dev = world.person(DEV_TG);
  };

  test('персона-админ: ответ в dev-чат, уровень меняется', async () => {
    await start([personaOf('marina')]);
    await dev.say('/persona marina');

    await dev.say('/log_level debug');

    expect(dev.last().text).toBe(CHANGED);
    expect(levelChanges(world)).toHaveLength(1);
  });

  test('персона вне админов — тишина: ни ответа, ни смены уровня, беседе команда не доходит', async () => {
    await start([personaOf('marina')]);

    await dev.say('/log_level debug');

    expect(sentMessages(world)).toEqual([]);
    expect(levelChanges(world)).toEqual([]);
  });

  test('реальный аккаунт dev среди админов, но персона нет — тишина', async () => {
    await start([DEV_TG]);

    await dev.say('/log_level debug');

    expect(sentMessages(world)).toEqual([]);
    expect(levelChanges(world)).toEqual([]);
  });

  test('переключился с персоны-админа на обычную — снова тишина', async () => {
    await start([personaOf('marina')]);
    await dev.say('/persona marina');
    await dev.say('/log_level debug');
    expect(levelChanges(world)).toHaveLength(1);
    const before = sentMessages(world).length;

    await dev.say('/persona oleg');
    await dev.say('/log_level info');

    expect(sentMessages(world)).toHaveLength(before + 1);
    expect(dev.last().text).toContain('Теперь ты — Олег');
    expect(levelChanges(world)).toHaveLength(1);
  });

  test('не dev-пользователь, админ: ответ в его чат, уровень меняется; не админ — тишина', async () => {
    await start([ADMIN_TG]);
    const admin = world.person(ADMIN_TG);
    const other = world.person(OTHER);

    await other.say('/log_level debug');
    expect(sentMessages(world)).toEqual([]);

    await admin.say('/log_level debug');

    expect(admin.last().text).toBe(CHANGED);
    expect(textsOf(dev)).toEqual([]);
    expect(levelChanges(world)).toHaveLength(1);
  });
});

describe('/log_level без dev', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('log-level', {
      adminTelegramIds: [ADMIN_TG],
    });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('админ: простой текст без parse_mode и сущностей; в лог — уровень, без telegramId и введённого текста', async () => {
    const admin = world.person(ADMIN_TG);

    await admin.say('/log_level');
    await admin.say('/log_level bogus');
    await admin.say('/log_level debug');

    expect(textsOf(admin)).toHaveLength(3);
    expect(admin.last().text).toBe(CHANGED);
    const sent = sentMessages(world);
    for (const call of sent) {
      expect(call.params).not.toHaveProperty('parse_mode');
      expect(call.params).not.toHaveProperty('entities');
    }
    const dump = JSON.stringify(world.logger.records);
    expect(dump).not.toContain(String(ADMIN_TG));
    expect(dump).not.toContain('bogus');
  });

  test('не админ — тишина: ни ответа, ни беседы, ни смены уровня', async () => {
    const other = world.person(OTHER);

    await other.say('/log_level debug');
    await other.say('/log_level');

    expect(sentMessages(world)).toEqual([]);
    expect(levelChanges(world)).toEqual([]);
    expect(JSON.stringify(world.logger.records)).not.toContain(String(OTHER));
  });

  test('админ в группе — игнор: уровень не меняется', async () => {
    await world.receive(
      world.updates.groupText(COMMUNITY, ADMIN_TG, '/log_level debug'),
    );

    expect(sentMessages(world)).toEqual([]);
    expect(levelChanges(world)).toEqual([]);
  });

  test('прочие команды и текст админа идут беседе', async () => {
    const admin = world.person(ADMIN_TG);

    await admin.say('/start');

    expect(admin.last().text).toContain(MENU_HINT);
    expect(levelChanges(world)).toEqual([]);
  });
});
