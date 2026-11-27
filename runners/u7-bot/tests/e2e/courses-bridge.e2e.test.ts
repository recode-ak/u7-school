import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import {
  CreateStreamUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import {
  CreateCourseWishUcDef,
  WishModuleDef,
} from '@u7-scl/domain/wish/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import { BRIDGE_PATHS } from '../../src/bridge/bridge.const';
import { JsonBotSessionRepo } from '../../src/infra/json-bot-session-repo';
import {
  type BridgePerson,
  BridgeWorld,
  buttonData,
} from '../helpers/bridge-world';
import type { TestApp } from '../helpers/test-app';
import { waitUntil } from '../helpers/wait-until';
import { CORE_EDUCATION_WORLD, type WorldDefinition } from '../worlds';

// Курсы на мосте перехода (Ф6 трека courses-dmg-ui): «📖 Курсы» и прошлые
// кнопки каталога ведут в каталог беседы, кнопки уведомлений `learning` —
// на экран желания модуля, выходы беседы — в старый механизм с данными
// (запись на поток — уже переход на экран записи беседы),
// `/link` и `/start <код>` — ссылки на экран между двумя людьми. Транзит
// пакета (разбор кода, коллизия, отказ внутри беседы) проверен в `dmg-ui`.

const GUEST_TG = 1001; // «Гость»
const CANDIDATE_TG = 1002; // «Кандидат»
const MARINA_TG = 1007; // «Марина»

const CANDIDATE_UUID = '22222222-2222-2222-2222-222222222222';
const MARINA_UUID = '77777777-7777-4777-8777-777777777777';

const COURSE_JS = 'fafafafa-baba-4aba-8aba-babababababa'; // «Основы программирования»
const COURSE_TITLE = 'Основы программирования';
const COURSE_WITH_QUESTIONNAIRE = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const MODULE_JS_SYNTAX = 'a0a0a0a0-a0a0-a0a0-a0a0-a0a0a0a0a0a0'; // «JavaScript Основы»
const MODULE_ALGORITHMS = 'a1a1a1a1-b1b1-4b1b-8b1b-b1b1b1b1b1b1'; // «Базовые алгоритмы и поиск»
const LESSON_VARIABLES = 'c0c0c0c0-c0c0-c0c0-c0c0-c0c0c0c0c0c0';

const INVITE_LINK = 'Приглашение на поток';
const SCHOOL_HUB_TITLE = `🏫 ${TEST_SCHOOL.name}`;
const CATALOG_MARK = 'Курс 1/';
const LINK_PREFIX = 'start=';
const WISH_AT = Date.UTC(2026, 8, 20, 12, 0, 0);

/** Мир желаний: Кандидат выразил желание пройти курс, Марина ждёт анкету курса. */
const WISHES_WORLD: WorldDefinition = {
  ...CORE_EDUCATION_WORLD,
  name: 'courses-bridge-wishes',
  description: 'core-education с желанием Кандидата и «ждущим анкету» Марины',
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
    {
      uuid: 'aa000002-0000-4000-8000-000000000002',
      userId: MARINA_UUID,
      target: { kind: 'course', courseId: COURSE_WITH_QUESTIONNAIRE },
      status: 'pending',
      createdAt: WISH_AT,
      updatedAt: WISH_AT,
      version: 0,
    },
  ],
};

/** Прошлая кнопка каталога: код `course:course-catalog:…` в сообщении старого механизма. */
const legacyCatalogButton = (text: string, action: string) => ({
  text,
  code: `course:course-catalog:${action}`,
});
const LEGACY_CATALOG_PATH = { path: 'course/course-catalog', seq: 4 };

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
        startDate: Date.UTC(2026, 9, 1),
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

describe('каталог курсов на мосте', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('courses-bridge-catalog');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('«📖 Курсы» главного меню: меню погашено маркером, каталог беседы — новым сообщением, путь старой сессии — якорь курсов', async () => {
    const guest = world.person(GUEST_TG);
    await guest.say('/start');
    const menu = guest.last();
    expect(menu.keyboard.flat().map((b) => b.text)).toEqual([
      '🏫 Школа',
      '📖 Курсы',
      '❓ Помощь',
    ]);

    await guest.press('📖 Курсы');

    const [retired, catalog] = guest.lines().slice(-2);
    expect(retired?.message_id).toBe(menu.message_id);
    expect(retired?.text.endsWith('Вы выбрали: 📖 Курсы')).toBe(true);
    expect(retired?.keyboard).toEqual([]);
    expect(catalog?.text).toContain(CATALOG_MARK);
    expect(world.dialogOf(GUEST_TG)?.path).toBe('course/bridge');
  });

  test('«↩️ Главное меню» каталога: экран старого — главное меню', async () => {
    const guest = world.person(GUEST_TG);
    await guest.say('/start');
    await guest.press('📖 Курсы');

    await guest.press('↩️ Главное меню');

    expect(guest.last().text).toContain('Главное меню');
    expect(world.dialogOf(GUEST_TG)?.path).toBe('app/menu');
  });

  test('прошлая кнопка каталога «lessons» — каталог беседы с начала', async () => {
    const planted = await world.plantLegacyScreen(
      GUEST_TG,
      LEGACY_CATALOG_PATH,
      legacyCatalogButton('Урок', `lessons:${LESSON_VARIABLES}`),
    );
    world = await world.restart();
    const guest = world.person(GUEST_TG);

    await guest.tap(planted.data, planted.line.message_id);

    expect(guest.last().text).toContain(CATALOG_MARK);
    expect(world.dialogOf(GUEST_TG)?.path).toBe('course/bridge');
  });

  test('прошлая кнопка каталога «apply» со сжатым uuid курса (short-id) — экран желания курса беседы', async () => {
    await new JsonBotSessionRepo(
      `${world.dbDir}/bot/sessions.json`,
      `${world.dbDir}/bot/short-ids.json`,
    ).saveShortId(`~${COURSE_JS.slice(0, 8)}`, COURSE_JS);
    const planted = await world.plantLegacyScreen(
      GUEST_TG,
      LEGACY_CATALOG_PATH,
      legacyCatalogButton('📝 Записаться', `apply:~${COURSE_JS.slice(0, 8)}`),
    );
    expect(planted.data).not.toContain(COURSE_JS);
    world = await world.restart();
    const guest = world.person(GUEST_TG);

    await guest.tap(planted.data, planted.line.message_id);

    expect(guest.last().text).toContain(COURSE_TITLE);
    expect(
      guest
        .last()
        .keyboard.flat()
        .map((b) => b.text),
    ).toContain('🎓 Хочу пройти курс');
    expect(world.dialogOf(GUEST_TG)?.path).toBe('course/bridge');
  });
});

describe('кнопки уведомлений learning: желание модуля (критерий 4)', () => {
  let world: BridgeWorld;

  afterEach(async () => {
    await world.cleanup();
  });

  const BUTTONS = [
    ['➡️ Следующий модуль', MODULE_ALGORITHMS, 'Базовые алгоритмы и поиск'],
    ['🔁 Пройти модуль снова', MODULE_JS_SYNTAX, 'JavaScript Основы'],
  ] as const;

  for (const [label, moduleId, title] of BUTTONS) {
    test(`«${label}» открывает экран желания модуля, желание фиксирует «Хочу пройти модуль»`, async () => {
      world = await BridgeWorld.create('courses-bridge-module-wish');
      const planted = await world.plantLegacyScreen(
        CANDIDATE_TG,
        { path: 'learning/hub', seq: 4 },
        legacyCatalogButton(label, `wish:${moduleId}`),
      );
      world = await world.restart();
      const candidate = world.person(CANDIDATE_TG);
      const statuses = async () =>
        (
          await world.app.wishRepo.findAllByUserAndTarget(CANDIDATE_UUID, {
            kind: 'module',
            moduleId,
          })
        ).map((wish) => wish.snapshot().status);

      await candidate.tap(planted.data, planted.line.message_id);

      expect(candidate.last().text).toContain(title);
      expect(candidate.last().text).toContain('Хочу пройти модуль');
      expect(await statuses()).toEqual([]);

      await candidate.press('🎓 Хочу пройти модуль');

      expect(await statuses()).toEqual(['expressed']);
      expect(candidate.last().text).toContain('Записали на модуль');
    });
  }
});

describe('выходы беседы в старый механизм с данными', () => {
  let world: BridgeWorld;

  afterEach(async () => {
    await world.cleanup();
  });

  test('«▶️ Продолжить анкету» экрана желания курса — анкета курса старого механизма', async () => {
    world = await BridgeWorld.create('courses-bridge-exit-questionnaire', {
      world: WISHES_WORLD,
    });
    const planted = await world.plantLegacyScreen(
      MARINA_TG,
      LEGACY_CATALOG_PATH,
      legacyCatalogButton(
        '📝 Записаться',
        `apply:${COURSE_WITH_QUESTIONNAIRE}`,
      ),
    );
    world = await world.restart();
    const marina = world.person(MARINA_TG);
    await marina.tap(planted.data, planted.line.message_id);
    expect(marina.last().text).toContain('Анкета по курсу');

    await marina.press('▶️ Продолжить анкету');

    expect(world.dialogOf(MARINA_TG)?.path).toBe('questionnaire/fill');
  });

  test('«🎓 Хочу пройти курс» анкетного курса — желание pending, приглашение анкеты старого механизма, кнопка открывает Q1', async () => {
    world = await BridgeWorld.create('courses-bridge-wish-questionnaire');
    const planted = await world.plantLegacyScreen(
      GUEST_TG,
      LEGACY_CATALOG_PATH,
      legacyCatalogButton(
        '📝 Записаться',
        `apply:${COURSE_WITH_QUESTIONNAIRE}`,
      ),
    );
    world = await world.restart();
    const guest = world.person(GUEST_TG);
    const guestUuid = '11111111-1111-1111-1111-111111111111';
    const statuses = async () =>
      (
        await world.app.wishRepo.findAllByUserAndTarget(guestUuid, {
          kind: 'course',
          courseId: COURSE_WITH_QUESTIONNAIRE,
        })
      ).map((wish) => wish.snapshot().status);
    await guest.tap(planted.data, planted.line.message_id);
    expect(await statuses()).toEqual([]);

    const screen = await guest.press('🎓 Хочу пройти курс');

    expect(await statuses()).toEqual(['pending']);
    expect(
      guest.lines().find((l) => l.message_id === screen.message_id)?.text,
    ).toContain('пришла отдельным сообщением');
    await waitUntil(() =>
      guest.lines().some((l) => l.text.includes('Для вас подготовлена анкета')),
    );
    const invite = guest
      .lines()
      .findLast((l) => l.text.includes('Для вас подготовлена анкета'));
    expect(invite?.message_id).not.toBe(screen.message_id);

    await guest.press('▶️ Заполнить анкету');

    await waitUntil(() =>
      guest.lines().some((l) => l.text.includes('Вопрос 1 из 3')),
    );
    expect(world.dialogOf(GUEST_TG)?.path).toBe('questionnaire/fill');
  });

  test('«📝 Записаться» экрана приглашения — экран записи беседы, а не старого механизма: путь — якорь беседы, записи ещё нет', async () => {
    world = await BridgeWorld.create('courses-bridge-exit-enroll');
    const wisher = world.person(CANDIDATE_TG);
    await openEnrollment(world.app);
    await waitUntil(() => wisher.lines().length > 0);
    await wisher.press(INVITE_LINK);

    await wisher.press('📝 Записаться');

    const labels = wisher
      .last()
      .keyboard.flat()
      .map((button) => button.text);
    expect(labels).toContain('К потоку');
    expect(
      wisher.lines().some((line) => line.text.includes('Вы успешно записаны')),
    ).toBe(false);
    expect(BRIDGE_PATHS).toContain(world.dialogOf(CANDIDATE_TG)?.path ?? '');
  });
});

describe('ссылки на экраны (критерий 5)', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('courses-bridge-links', {
      world: WISHES_WORLD,
    });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Экран желания курса «Основы программирования» у Кандидата, у которого желание выражено. */
  async function openCandidateWish() {
    const planted = await world.plantLegacyScreen(
      CANDIDATE_TG,
      LEGACY_CATALOG_PATH,
      legacyCatalogButton('📝 Записаться', `apply:${COURSE_JS}`),
    );
    world = await world.restart();
    const candidate = world.person(CANDIDATE_TG);
    await candidate.tap(planted.data, planted.line.message_id);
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
    expect(world.dialogOf(GUEST_TG)?.path).toBe('school/bridge');
  });

  test('неизвестный код по формату — заметка «Ссылка не найдена» и хаб школы, без падения', async () => {
    const guest = world.person(GUEST_TG);

    await guest.say('/start Zz9_-Zz9_-Zz9_-Zz9_-Zz');

    expect(
      guest.lines().some((l) => l.text.includes('Ссылка не найдена')),
    ).toBe(true);
    expect(guest.last().text).toContain(SCHOOL_HUB_TITLE);
  });

  test('/start courses — ссылка на каталог без кода: каталог беседы', async () => {
    const guest = world.person(GUEST_TG);

    await guest.say('/start courses');

    expect(guest.last().text).toContain(CATALOG_MARK);
    expect(world.dialogOf(GUEST_TG)?.path).toBe('school/bridge');
  });

  test('/link на экране старого механизма — ответ без ссылки', async () => {
    const guest = world.person(GUEST_TG);
    await guest.say('/start');

    await guest.say('/link');

    expect(guest.last().text).toContain(
      'Ссылку можно получить только на экранах школы, потоков, курсов и отзывов',
    );
    expect(guest.last().text).not.toContain(LINK_PREFIX);
  });
});

describe('ссылка уведомления, затем /link', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('courses-bridge-notice-link');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('после нажатия ссылки приглашения /link отвечает беседа: ссылка, а не ответ старого механизма', async () => {
    const wisher = world.person(CANDIDATE_TG);
    await openEnrollment(world.app);
    await waitUntil(() => wisher.lines().length > 0);
    await wisher.press(INVITE_LINK);
    expect(world.dialogOf(CANDIDATE_TG)?.path).toBe('school/bridge');

    await wisher.say('/link');

    expect(wisher.last().text).toContain(LINK_PREFIX);
  });
});

describe('анкета и общий диспетчер: якорь hold по показу экрана беседы', () => {
  let world: BridgeWorld;
  let guest: BridgePerson;

  beforeEach(async () => {
    world = await BridgeWorld.create('courses-bridge-questionnaire-hold');
    const planted = await world.plantLegacyScreen(
      GUEST_TG,
      LEGACY_CATALOG_PATH,
      legacyCatalogButton(
        '📝 Записаться',
        `apply:${COURSE_WITH_QUESTIONNAIRE}`,
      ),
    );
    world = await world.restart();
    guest = world.person(GUEST_TG);
    await guest.tap(planted.data, planted.line.message_id);
    await guest.press('🎓 Хочу пройти курс');
    await waitUntil(() =>
      guest.lines().some((l) => l.text.includes('Для вас подготовлена анкета')),
    );
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('кнопка ушедшего экрана courseWish после «▶️ Продолжить анкету» — «Эта кнопка устарела», ввод анкеты цел, следующий текст — ответ анкеты', async () => {
    const screen = await guest.press('▶️ Продолжить анкету');
    await waitUntil(() =>
      guest.lines().some((l) => l.text.includes('Вопрос 1 из 3')),
    );
    expect(world.dialogOf(GUEST_TG)?.path).toBe('questionnaire/fill');

    await guest.tap(
      buttonData(screen, '▶️ Продолжить анкету'),
      screen.message_id,
    );

    expect(world.lastAnswer()).toContain('Эта кнопка устарела');
    expect(world.dialogOf(GUEST_TG)?.path).toBe('questionnaire/fill');
    expect(world.dialogOf(GUEST_TG)?.input).toBeDefined();

    await guest.say('2');

    // Вопрос 1 — с выбором: текст не принимает анкета, а не беседа («Выберите вариант.»).
    expect(guest.last().text).toContain('Ошибка валидации');
    expect(world.dialogOf(GUEST_TG)?.path).toBe('questionnaire/fill');
  });

  test('ссылка беседы с показом экрана посреди анкеты — ввод старого снят, экран у беседы, текст идёт беседе', async () => {
    await guest.press('▶️ Продолжить анкету');
    await waitUntil(() =>
      guest.lines().some((l) => l.text.includes('Вопрос 1 из 3')),
    );
    expect(world.dialogOf(GUEST_TG)?.input).toBeDefined();

    await guest.say('/start courses');

    expect(guest.last().text).toContain(CATALOG_MARK);
    expect(world.dialogOf(GUEST_TG)?.path).toBe('school/bridge');
    expect(world.dialogOf(GUEST_TG)?.input).toBeUndefined();

    await guest.say('привет');

    expect(guest.last().text).toBe('Выберите вариант.');
  });
});
