import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  CreateStreamUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import {
  CreateCourseWishUcDef,
  WishModuleDef,
} from '@u7-scl/domain/wish/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import { BotWorld } from '../helpers/bot-world';
import type { TestApp } from '../helpers/test-app';
import { waitUntil } from '../helpers/wait-until';
import { CORE_EDUCATION_WORLD, type WorldDefinition } from '../worlds';

// Курсы в беседе: «📖 Курсы» и «↩️ Главное меню» каталога, ссылки на экраны
// (`/link` и `/start <код>` между двумя людьми), ссылка уведомления и затем
// `/link`. Транзит пакета (разбор кода, коллизия, отказ внутри беседы)
// проверен в `dmg-ui`.

const GUEST_TG = 1001; // «Гость»
const CANDIDATE_TG = 1002; // «Кандидат»

const CANDIDATE_UUID = '22222222-2222-2222-2222-222222222222';

const COURSE_JS = 'fafafafa-baba-4aba-8aba-babababababa'; // «Основы программирования»
const COURSE_TITLE = 'Основы программирования';
const MODULE_JS_SYNTAX = 'a0a0a0a0-a0a0-a0a0-a0a0-a0a0a0a0a0a0'; // «JavaScript Основы»

const INVITE_LINK = 'Приглашение на поток';
const MENU_HINT = 'Здесь — школа, курсы и учёба. Выбери раздел.';
const CATALOG_MARK = 'Курс 1/';
const LINK_PREFIX = 'start=';
const WISH_AT = Date.UTC(2026, 8, 20, 12, 0, 0);

/** Мир желаний: Кандидат выразил желание пройти курс. */
const WISHES_WORLD: WorldDefinition = {
  ...CORE_EDUCATION_WORLD,
  name: 'courses-wishes',
  description: 'core-education с желанием Кандидата',
  wishes: [
    {
      uuid: 'aa000001-0000-4000-8000-000000000001',
      userId: CANDIDATE_UUID,
      target: { kind: 'course', courseId: COURSE_JS },
      status: 'expressed',
      createdAt: WISH_AT,
      updatedAt: WISH_AT,
      version: 0,
    },
  ],
};

/** Желание Кандидата на курс и открытие набора ментором: желающему приходит приглашение. */
async function openEnrollment(app: TestApp): Promise<void> {
  const wisher = await app.userByTelegramId(CANDIDATE_TG);
  const mentor = await app.userByTelegramId(1004);
  expectOk(
    await app.apiApp.dispatch(
      WishModuleDef,
      CreateCourseWishUcDef.command({ courseId: COURSE_JS }),
      wisher,
      testTrace(),
    ),
  );
  expectOk(
    await app.apiApp.dispatch(
      StreamModuleDef,
      CreateStreamUcDef.command({
        title: 'Основы JS — Поток осени',
        description: 'Набор на первый модуль',
        moduleId: MODULE_JS_SYNTAX,
        startDate: Date.UTC(2099, 0, 1, 14),
      }),
      mentor,
      testTrace(),
    ),
  );
}

/** Код ссылки из текста заметки `/link`: Telegram мог экранировать знаки. */
function linkCodeOf(text: string): string {
  const raw = text.split(LINK_PREFIX)[1] ?? '';
  return raw.replaceAll('\\', '').split(/\s/)[0] ?? '';
}

describe('каталог курсов', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('courses-catalog');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('«📖 Курсы» меню беседы: каталог правит меню на месте', async () => {
    const guest = world.person(GUEST_TG);
    await guest.say('/start');
    const menu = guest.last();

    await guest.press('📖 Курсы');

    expect(guest.last().message_id).toBe(menu.message_id);
    expect(guest.last().text).toContain(CATALOG_MARK);
  });

  test('«↩️ Главное меню» каталога — меню беседы', async () => {
    const guest = world.person(GUEST_TG);
    await guest.say('/start');
    await guest.press('📖 Курсы');

    await guest.press('↩️ Главное меню');

    expect(guest.last().text).toContain(MENU_HINT);
  });
});

describe('ссылки на экраны', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('courses-links', {
      world: WISHES_WORLD,
    });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Экран желания курса «Основы программирования» у Кандидата, у которого желание выражено: из каталога. */
  async function openCandidateWish() {
    const candidate = world.person(CANDIDATE_TG);
    await candidate.say('/start');
    await candidate.press('📖 Курсы');
    await candidate.press('🎯 Моё желание');
    return candidate;
  }

  test('/link на экране беседы — ссылка; /start <код> у другого человека — тот же экран с его данными', async () => {
    const candidate = await openCandidateWish();
    expect(candidate.last().text).toContain('зафиксировано');

    await candidate.say('/link');
    const code = linkCodeOf(candidate.last().text);
    expect(code).toHaveLength(22);
    const guest = world.person(GUEST_TG);
    await guest.say(`/start ${code}`);

    expect(guest.last().text).toContain(COURSE_TITLE);
    expect(guest.last().text).toContain('Хочу пройти курс');
    expect(
      guest
        .last()
        .keyboard.flat()
        .map((b) => b.text),
    ).toContain('🎓 Хочу пройти курс');
  });

  test('неизвестный код по формату — заметка «Ссылка не найдена» и меню, без падения', async () => {
    const guest = world.person(GUEST_TG);

    await guest.say('/start Zz9_-Zz9_-Zz9_-Zz9_-Zz');

    expect(
      guest.lines().some((l) => l.text.includes('Ссылка не найдена')),
    ).toBe(true);
    expect(guest.last().text).toContain(MENU_HINT);
  });

  test('/start courses — ссылка на каталог без кода: каталог беседы', async () => {
    const guest = world.person(GUEST_TG);

    await guest.say('/start courses');

    expect(guest.last().text).toContain(CATALOG_MARK);
  });
});

describe('ссылка уведомления, затем /link', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('courses-notice-link');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('после нажатия ссылки приглашения /link отвечает ссылкой на экран', async () => {
    const wisher = world.person(CANDIDATE_TG);
    await openEnrollment(world.app);
    await waitUntil(() => wisher.lines().length > 0);
    await wisher.press(INVITE_LINK);

    await wisher.say('/link');

    expect(wisher.last().text).toContain(LINK_PREFIX);
  });
});
