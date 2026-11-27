import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import type { BotChatLine } from 'dmg-ui/tg-bot/testing';
import { DEV_PERSONAS } from '../../scripts/dev-persona';
import {
  type BridgePerson,
  BridgeWorld,
  buttonData,
} from '../../tests/helpers/bridge-world';

/** Текст проекта на кнопку ушедшего экрана `dmg-ui` (замена текстов беседы). */
const STALE_BUTTON =
  'Эта кнопка устарела. Наберите /start — откроется главное меню.';

// Мост на боевой сборке бота: переходы в обе стороны, сдвиг штампа,
// закрытый экран школы, команды и текст при каждом механизме, порядок двух
// апдейтов чата, перезапуск, dev-чат, лог без данных.

const KNOWN = 1001;
const OTHER = 1002;
const DEV_TG = 999_111;
const HUB_TITLE = `🏫 ${TEST_SCHOOL.name}`;
const ANCHOR = 'school/bridge';
const STALE = 'Экран устарел — нажмите /start';
/** Потолок ожидания ответа другого чата: дольше — значит, он ждёт чужую очередь. */
const OTHER_CHAT_LIMIT_MS = 2000;
const GROUP = -100_500;
const BUTTONS_ONLY =
  'Сейчас я работаю с кнопками — сообщения не принимаются. Наберите /help — справка.';

/** `/start` и «🏫 Школа» меню; возвращает меню до нажатия. */
async function enterSchool(person: BridgePerson): Promise<BotChatLine> {
  await person.say('/start');
  const menu = person.last();
  await person.tap(buttonData(menu, '🏫 Школа'), menu.message_id);
  return menu;
}

/** Сообщение чата с `message_id`. */
const lineOf = (person: BridgePerson, messageId: number) =>
  person.lines().find((line) => line.message_id === messageId);

describe('Мост: переходы старый механизм ↔ беседа школы', () => {
  let world: BridgeWorld;
  let guest: BridgePerson;

  beforeEach(async () => {
    world = await BridgeWorld.create('school-bridge-story');
    guest = world.person(KNOWN);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('туда: меню погашено маркером «🏫 Школа», хаб беседы — новым сообщением ниже, путь — якорь', async () => {
    const menu = await enterSchool(guest);

    const [retired, hub] = guest.lines().slice(-2);
    expect(retired?.message_id).toBe(menu.message_id);
    expect(retired?.text.endsWith('Вы выбрали: 🏫 Школа')).toBe(true);
    expect(retired?.keyboard).toEqual([]);
    expect(hub?.text).toContain(HUB_TITLE);
    expect(world.dialogOf(KNOWN)?.path).toBe(ANCHOR);
  });

  test('обратно к потокам: хаб погашен строкой «Вы выбрали: 📚 Потоки», каталог старого — новым сообщением', async () => {
    await enterSchool(guest);

    const hub = await guest.press('📚 Потоки');

    const retired = lineOf(guest, hub.message_id);
    expect(retired?.text.endsWith('-----\nВы выбрали: 📚 Потоки')).toBe(true);
    expect(retired?.keyboard).toEqual([]);
    expect(guest.last().message_id).toBe(hub.message_id + 1);
    expect(guest.last().text).toContain('Потоки курсов');
    expect(world.dialogOf(KNOWN)?.path).toBe('stream/catalog');
  });

  test('обратно в меню: «↩️ Главное меню» хаба — хаб погашен строкой выбора, короткое меню старого', async () => {
    await enterSchool(guest);

    const hub = await guest.press('↩️ Главное меню');

    const retired = lineOf(guest, hub.message_id);
    expect(retired?.text.endsWith('-----\nВы выбрали: ↩️ Главное меню')).toBe(
      true,
    );
    expect(retired?.keyboard).toEqual([]);
    expect(guest.last().text).toContain('*Главное меню*');
    expect(world.dialogOf(KNOWN)?.path).toBe('app/menu');
  });

  test('«⬅️ Назад в школу» каталога: каталог погашен маркером, хаб — новым сообщением', async () => {
    await enterSchool(guest);
    await guest.press('📚 Потоки');

    const catalog = await guest.press('⬅️ Назад в школу');

    const retired = lineOf(guest, catalog.message_id);
    expect(retired?.text.endsWith('Вы выбрали: ⬅️ Назад в школу')).toBe(true);
    expect(retired?.keyboard).toEqual([]);
    expect(guest.last().message_id).toBeGreaterThan(catalog.message_id);
    expect(guest.last().text).toContain(HUB_TITLE);
    expect(world.dialogOf(KNOWN)?.path).toBe(ANCHOR);
  });

  test('сдвиг штампа: кнопка прежнего меню после входа в школу — «Экран устарел», хаб второй раз не отправлен', async () => {
    const menu = await enterSchool(guest);

    await guest.tap(buttonData(menu, '🏫 Школа'), menu.message_id);

    expect(world.lastAnswer()).toBe(STALE);
    const hubs = guest.lines().filter((l) => l.text.includes(HUB_TITLE));
    expect(hubs).toHaveLength(1);
  });

  test('сдвиг штампа при старом пути school/hub: кнопка живого старого хаба ведёт в беседу, повтор — «Экран устарел»', async () => {
    const { line, data } = await world.plantLegacyScreen(
      KNOWN,
      { path: 'school/hub', seq: 4 },
      { text: '💬 Отзывы', code: 'school:reviews:list' },
    );
    world = await world.restart();
    guest = world.person(KNOWN);

    await guest.tap(data, line.message_id);
    expect(guest.last().text).toContain(HUB_TITLE);
    expect(world.dialogOf(KNOWN)?.path).toBe(ANCHOR);

    await guest.tap(data, line.message_id);
    expect(world.lastAnswer()).toBe(STALE);
  });

  test('ссылка закрытого хаба после «📚 Потоки» — «кнопка устарела» с подсказкой /start, каталог старого жив, путь старой сессии прежний', async () => {
    await enterSchool(guest);
    const hub = guest.last();
    await guest.press('📚 Потоки');

    await guest.tap(buttonData(hub, '💬 Отзывы'), hub.message_id);

    expect(world.lastAnswer()).toBe(STALE_BUTTON);
    expect(guest.last().text).toContain('Потоки курсов');
    expect(guest.last().keyboard.flat()).not.toEqual([]);
    expect(world.dialogOf(KNOWN)?.path).toBe('stream/catalog');
  });

  test('/start при живом экране школы — приветствие старого с меню', async () => {
    await enterSchool(guest);

    await guest.say('/start');

    expect(guest.last().text).toContain('Привет, Гость');
    expect(world.dialogOf(KNOWN)?.path).toBe('app/menu');
  });

  // Пока жив мост перехода, любую команду забирает старый механизм: `/help`
  // на экране школы — его общая справка, а не справка экрана (D-UI-107).
  test('/help при живом экране школы — общий справочник', async () => {
    await enterSchool(guest);

    await guest.say('/help');

    expect(guest.last().text).toContain('Как со мной работать');
  });

  // `/cancel` на якоре — сигнал беседы: без черновика она показывает
  // экран заново, короткое меню старого не открывается.
  test('/cancel при живом экране школы — экран беседы заново, короткого меню нет, путь — якорь', async () => {
    await enterSchool(guest);

    await guest.say('/cancel');

    expect(guest.last().text).toContain(HUB_TITLE);
    expect(guest.lines().some((l) => l.text.includes('*Главное меню*'))).toBe(
      false,
    );
    expect(world.dialogOf(KNOWN)?.path).toBe(ANCHOR);
  });

  test('/cancel при живом экране старого — короткое меню', async () => {
    await guest.say('/start');

    await guest.say('/cancel');

    expect(guest.last().text).toContain('*Главное меню*');
  });

  test('текст при живом экране школы — «Выберите вариант.» беседы', async () => {
    await enterSchool(guest);

    await guest.say('привет');

    expect(guest.last().text).toBe('Выберите вариант.');
  });

  test('текст при живом меню — подсказка старого «работаю с кнопками»', async () => {
    await guest.say('/start');

    await guest.say('привет');

    await world.api.reached((journal) =>
      journal.some(
        (c) => c.method === 'sendMessage' && c.params.text === BUTTONS_ONLY,
      ),
    );
    expect(guest.lines().some((l) => l.text === 'Выберите вариант.')).toBe(
      false,
    );
  });

  test('порядок: команда старому ждёт, пока беседа того же чата не ответит на нажатие', async () => {
    await enterSchool(guest);
    const held = await guest.pressHeld('💬 Отзывы');

    const helping = guest.say('/help');
    held.release();
    await Promise.all([held.done, helping]);

    const journal = world.api.journal;
    const answered = journal.findLastIndex(
      (c) => c.method === 'answerCallbackQuery',
    );
    const helped = journal.findIndex(
      (c) =>
        c.method === 'sendMessage' &&
        c.params.chat_id === KNOWN &&
        c.params.text.includes('Как со мной работать'),
    );
    expect(helped).toBeGreaterThan(answered);
  });

  test('порядок: другой чат отвечает, пока беседа этого чата задержана', async () => {
    await enterSchool(guest);
    const held = await guest.pressHeld('💬 Отзывы');

    const verdict = await Promise.race([
      world.send(world.updates.text(OTHER, '/help')).then(() => 'ответил'),
      Bun.sleep(OTHER_CHAT_LIMIT_MS).then(() => 'ждёт'),
    ]);
    const answeredWhileHeld = world.person(OTHER).lines().length;
    held.release();
    await held.done;

    expect(verdict).toBe('ответил');
    expect(answeredWhileHeld).toBeGreaterThan(0);
  });

  test('перезапуск посреди школы: «💬 Отзывы» правит то же сообщение, текст — беседе', async () => {
    await enterSchool(guest);
    const hub = guest.last();
    world = await world.restart();
    guest = world.person(KNOWN);

    await guest.tap(buttonData(hub, '💬 Отзывы'), hub.message_id);
    expect(lineOf(guest, hub.message_id)?.edits).toBe(1);
    expect(guest.last().message_id).toBe(hub.message_id);

    await guest.say('привет');
    expect(guest.last().text).toBe('Выберите вариант.');
  });

  test('перезапуск посреди школы: кнопка прежнего меню — «Экран устарел», «📚 Потоки» — каталог', async () => {
    const menu = await enterSchool(guest);
    world = await world.restart();
    guest = world.person(KNOWN);

    await guest.tap(buttonData(menu, '🏫 Школа'), menu.message_id);
    expect(world.lastAnswer()).toBe(STALE);

    await guest.press('📚 Потоки');
    expect(guest.last().text).toContain('Потоки курсов');
    expect(world.dialogOf(KNOWN)?.path).toBe('stream/catalog');
  });

  test('лог моста и беседы без данных: ни telegramId, ни текстов, ни callback_data', async () => {
    await enterSchool(guest);
    const hub = guest.last();
    await guest.press('📚 Потоки');

    const dump = JSON.stringify(world.logger.records);
    expect(dump).not.toContain(String(KNOWN));
    expect(dump).not.toContain(HUB_TITLE);
    expect(dump).not.toContain('Потоки');
    expect(dump).not.toContain(buttonData(hub, '💬 Отзывы'));
    expect(dump).not.toContain('school:hub:open');
    expect(dump).not.toContain('stream:catalog:list');
  });

  test('чужая кнопка: ссылка беседы другого собеседника в моём чате — «кнопка устарела», хаб другого не открыт', async () => {
    const other = world.person(OTHER);
    await enterSchool(other);
    const foreign = buttonData(other.last(), '💬 Отзывы');
    await enterSchool(guest);
    const before = { mine: guest.lines(), others: other.lines() };

    await guest.tap(foreign, guest.last().message_id);

    expect(world.lastAnswer()).toBe(STALE_BUTTON);
    expect(guest.lines()).toEqual(before.mine);
    expect(other.lines()).toEqual(before.others);
    expect(world.dialogOf(KNOWN)?.path).toBe(ANCHOR);
  });

  test('чужая кнопка: собранный вручную вход в мост с чужим или нулевым штампом — «Экран устарел», хаба нет', async () => {
    await guest.say('/start');
    const menu = guest.last();
    const seq = world.dialogOf(KNOWN)?.seq ?? 0;

    for (const stamp of ['0', (seq + 1).toString(36)]) {
      await guest.tap(`school:bridge:open:~${stamp}`, menu.message_id);
      expect(world.lastAnswer()).toBe(STALE);
    }

    expect(guest.lines().some((l) => l.text.includes(HUB_TITLE))).toBe(false);
    expect(world.dialogOf(KNOWN)).toEqual({ path: 'app/menu', seq });
  });

  test('чужая кнопка: ссылка беседы, нажатая в группе, — входа в школу нет', async () => {
    await enterSchool(guest);
    const link = buttonData(guest.last(), '💬 Отзывы');
    const before = guest.lines();

    await guest.tapInGroup(GROUP, link, 1);

    expect(guest.lines()).toEqual(before);
    expect(world.api.chat(GROUP)).toEqual([]);
    expect(world.dialogOf(KNOWN)?.path).toBe(ANCHOR);
  });
});

describe('Мост: подмена личности в dev-чате', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('school-bridge-dev', { dev: DEV_TG });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('персона в dev-чате: хаб и каталог — в dev-чате, беседа — по персоне', async () => {
    const persona = DEV_PERSONAS[0]?.telegramId;
    if (persona === undefined) throw new Error('персон нет');
    const dev = world.person(DEV_TG);

    await enterSchool(dev);
    expect(dev.last().text).toContain(HUB_TITLE);
    await dev.press('📚 Потоки');

    expect(dev.last().text).toContain('Потоки курсов');
    expect(world.person(persona).lines()).toEqual([]);
    const file = createHash('sha256').update(String(persona)).digest('hex');
    expect(existsSync(join(world.conversations, `${file}.json`))).toBe(true);
  });
});
