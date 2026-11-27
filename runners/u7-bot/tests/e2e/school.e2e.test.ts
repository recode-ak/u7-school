import { afterEach, describe, expect, test } from 'bun:test';
import { BridgeWorld } from '../helpers/bridge-world';
import { CORE_EDUCATION_WORLD, type WorldDefinition } from '../worlds';

// Сквозной путь школы на боевой сборке моста: старое меню → хаб беседы →
// отзывы → листание → потоки старого → хаб → главное меню. Экраны и ветки
// школы покрывают `runners/u7-bot/src/ui/open-school-bot-screens.test.ts` и снимки; здесь —
// проводка домена и фикстур мира до экрана и переходы между механизмами.

const GUEST_TG = 1001;

/** Мир без отзывов: потоки школы есть, кампаний и отзывов нет. */
const WORLD_WITHOUT_REVIEWS: WorldDefinition = {
  ...CORE_EDUCATION_WORLD,
  name: 'school-without-reviews',
  campaigns: [],
  reviews: [],
};

/**
 * Мир, где у отзыва нет имён: кампания ссылается на несуществующего
 * студента (поток завершён — инвариант мира это допускает), автор отзыва
 * тоже не из `persons`. Живых student_mentor отзывов не осталось, поэтому
 * в срезе школы ровно одна карточка — с заглушками имён.
 */
const WORLD_WITH_UNKNOWN_NAMES: WorldDefinition = {
  ...CORE_EDUCATION_WORLD,
  name: 'school-unknown-names',
  campaigns: [
    ...(CORE_EDUCATION_WORLD.campaigns ?? []),
    {
      key: 'camp-ghost-subject',
      context: 'stream_fate',
      streamKey: 'stream-1-completed',
      subjectPersonKey: 'ghost-student',
      mentorPersonKey: 'dev',
      subjectOutcome: 'dropped',
      createdAt: 'T-2d',
      expiresAt: 'T+5d',
      participants: [],
    },
  ],
  reviews: [
    ...(CORE_EDUCATION_WORLD.reviews ?? []).filter(
      (r) => r.direction !== 'student_mentor',
    ),
    {
      key: 'rev-ghost-names',
      campaignKey: 'camp-ghost-subject',
      authorPersonKey: 'ghost-author',
      recipientPersonKey: 'ghost-student',
      direction: 'student_mentor',
      authorOutcome: 'dropped',
      text: 'Отзыв без имён',
      createdAt: 'T-1d',
    },
  ],
};

describe('E2E: школа на мосте перехода', () => {
  let world: BridgeWorld;

  afterEach(async () => {
    await world.cleanup();
  });

  test('сквозной: меню → хаб → отзывы → листание → потоки → хаб → главное меню', async () => {
    world = await BridgeWorld.create('school-e2e');
    const guest = world.person(GUEST_TG);

    await guest.say('/start');
    const menu = await guest.press('🏫 Школа');
    expect(
      guest.lines().find((l) => l.message_id === menu.message_id)?.keyboard,
    ).toEqual([]);
    expect(guest.last().text).toContain('U7 School');

    const hub = await guest.press('💬 Отзывы');
    const first = guest.lines().find((l) => l.message_id === hub.message_id);
    const card = first?.text ?? '';
    expect(card).toMatch(/1\/\d+/);
    expect(card).toContain('🎯 Повод: завершение потока');
    expect(card).toContain('✍️ От: ');
    expect(card).toContain('(студент, ');
    expect(card).toContain('👤 Кому: ');
    expect(card).toContain('(ментор)');
    expect(card).toContain('📚 Поток: «JS Core');
    expect(card).toMatch(/\d{2}\.\d{2}\.\d{4}/);
    expect(card).toContain('💬 «');

    const reviewsId = hub.message_id;
    await guest.press('След. ▶️');
    expect(guest.lines().find((l) => l.message_id === reviewsId)?.text).toMatch(
      /2\/\d+/,
    );

    await guest.press('Назад');
    const school = guest.last();
    await guest.press('📚 Потоки');
    const retired = guest
      .lines()
      .find((l) => l.message_id === school.message_id);
    expect(retired?.text.endsWith('Вы выбрали: 📚 Потоки')).toBe(true);
    expect(retired?.keyboard).toEqual([]);
    expect(guest.last().text).toContain('Потоки курсов');
    expect(world.dialogOf(GUEST_TG)?.path).toBe('stream/catalog');

    const catalog = await guest.press('⬅️ Назад в школу');
    expect(guest.last().message_id).toBeGreaterThan(catalog.message_id);
    expect(guest.last().text).toContain('U7 School');

    const lastHub = await guest.press('↩️ Главное меню');
    const lastRetired = guest
      .lines()
      .find((l) => l.message_id === lastHub.message_id);
    expect(lastRetired?.text.endsWith('Вы выбрали: ↩️ Главное меню')).toBe(true);
    expect(lastRetired?.keyboard).toEqual([]);
    expect(guest.last().text).toContain('Главное меню');
    expect(world.dialogOf(GUEST_TG)?.path).toBe('app/menu');
  });

  test('хаб → Сообщество → Назад — возврат в хаб', async () => {
    world = await BridgeWorld.create('school-community-e2e');
    const guest = world.person(GUEST_TG);
    await guest.say('/start');
    await guest.press('🏫 Школа');
    expect(guest.last().text).toContain('U7 School');

    await guest.press('👥 Сообщество');

    expect(guest.last().text).toContain('👥 Сообщество школы');
    const back = guest
      .last()
      .keyboard.flat()
      .some((b) => b.text === 'Назад');
    expect(back).toBe(true);

    await guest.press('Назад');

    expect(guest.last().text).toContain('U7 School');
    expect(
      guest
        .last()
        .keyboard.flat()
        .some((b) => b.text === '👥 Сообщество'),
    ).toBe(true);
  });

  test('P1-18: у школы нет отзывов — заглушка с кнопкой «Назад»', async () => {
    world = await BridgeWorld.create('school-empty-e2e', {
      world: WORLD_WITHOUT_REVIEWS,
    });
    const guest = world.person(GUEST_TG);
    await guest.say('/start');
    await guest.press('🏫 Школа');
    expect(guest.last().text).toContain('U7 School');

    await guest.press('💬 Отзывы');

    expect(guest.last().text).toContain('💬 Пока нет отзывов о школе.');
    expect(
      guest
        .last()
        .keyboard.flat()
        .some((b) => b.text === 'Назад'),
    ).toBe(true);
  });

  test('P1-19: имя ментора и автора не нашлось — подставляется «неизвестно»', async () => {
    world = await BridgeWorld.create('school-unknown-names-e2e', {
      world: WORLD_WITH_UNKNOWN_NAMES,
    });
    const guest = world.person(GUEST_TG);
    await guest.say('/start');
    await guest.press('🏫 Школа');

    await guest.press('💬 Отзывы');

    const text = guest.last().text;
    expect(text).toContain('✍️ От: неизвестно (студент');
    expect(text).toContain('👤 Кому: неизвестно (ментор)');
    expect(text).toContain('📚 Поток: «JS Core');
    expect(text).toContain('Отзыв без имён');
  });
});
