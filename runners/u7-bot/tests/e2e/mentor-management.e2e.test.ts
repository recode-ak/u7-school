import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from 'bun:test';
import { CourseBridgeController } from '../../src/bridge/course-bridge-controller';
import { Handoffs } from '../../src/bridge/handoffs';
import { AppController } from '../../src/controllers/app/app-controller';
import { LearningController } from '../../src/controllers/learning/controller';
import { MentorController } from '../../src/controllers/mentor/controller';
import type { U7BotActor } from '../../src/core/u7-bot-app-meta';
import type { DialogResponse } from '../../src/legacy-ui';
import { type BridgePerson, BridgeWorld } from '../helpers/bridge-world';
import { Screen } from '../helpers/screen';
import type { TestApp } from '../helpers/test-app';
import { createTestApp } from '../helpers/test-app';
import {
  createTestBotTransport,
  screensNewFirst,
  type TestBotTransport,
} from '../helpers/test-bot-transport';
import type {
  PersonDef,
  StreamDef,
  StudentDef,
  WorldDefinition,
} from '../worlds';
import { deterministicUuid } from '../worlds/uuid';

const SCHOOL_GROUP_URL = 'https://t.me/u7_school_group';

/** «JS Core — Поток 2» мира `core-education`: идёт обучение, ментор — `dev`. */
const ACTIVE_STREAM = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
const ACTIVE_TITLE = 'JS Core — Поток 2';
const ACTIVE_ROW = `🔵 ${ACTIVE_TITLE}`;

/** Последний отправленный экран пользователя (send+edit по messageId). */
function lastScreen(transport: TestBotTransport, tgId: number) {
  const [screen] = screensNewFirst(transport, tgId);
  if (!screen) throw new Error(`Нет экранов у пользователя ${tgId}`);
  return screen;
}

/** Отштампованный код кнопки по предикату кода (для мостов controller:…). */
function pressedCodeBy(
  transport: TestBotTransport,
  tgId: number,
  predicate: (code: string) => boolean,
): string {
  for (const screen of screensNewFirst(transport, tgId)) {
    const btn = screen.keyboard?.rows.flat().find((b) => predicate(b.code));
    if (btn) return btn.code;
  }
  throw new Error(`Кнопка по предикату не найдена на экранах ${tgId}`);
}

/**
 * E2E на мосте перехода: «Мои потоки» (старый механизм) → строка потока →
 * карточка беседы → «📋 Мои потоки» → «👥 Студенты» (монитор старого механизма)
 * → «⬅️ Назад к потоку» → карточка беседы. Каждая кнопка ведёт на ближайший
 * экран; путь старой сессии показывает, чей экран сейчас живой.
 */
describe('E2E: ментор — «Мои потоки» ↔ карточка беседы ↔ монитор (мост)', () => {
  let world: BridgeWorld;
  let mentor: BridgePerson;

  beforeEach(async () => {
    world = await BridgeWorld.create('mentor-management-bridge-e2e');
    mentor = world.person(1004);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Подписи кнопок последнего сообщения человека. */
  const labels = () =>
    mentor
      .last()
      .keyboard.flat()
      .map((button) => button.text);

  test('мои потоки → строка потока → карточка → «📋 Мои потоки» → строка → «👥 Студенты» с ⛔✅ → «⬅️ Назад к потоку» → карточка', async () => {
    await mentor.say('/start');
    await mentor.press('🛠️ Инструменты ментора');
    await mentor.press('📋 Мои потоки');
    expect(labels()).toContain(ACTIVE_ROW);
    expect(world.dialogOf(1004)?.path).toBe('mentor/my-streams');

    await mentor.press(ACTIVE_ROW);

    expect(mentor.last().text).toContain(ACTIVE_TITLE);
    expect(labels()).toEqual(
      expect.arrayContaining(['👥 Студенты', '✅ Завершить', '📋 Мои потоки']),
    );
    expect(world.dialogOf(1004)?.path).toBe('stream/bridge');

    await mentor.press('📋 Мои потоки');

    expect(mentor.last().text).toContain('Мои потоки');
    expect(labels()).toContain(ACTIVE_ROW);
    expect(world.dialogOf(1004)?.path).toBe('mentor/my-streams');

    await mentor.press(ACTIVE_ROW);
    await mentor.press('👥 Студенты');

    expect(mentor.last().text).toContain('Студенты потока');
    expect(labels()).toEqual(expect.arrayContaining(['⛔', '✅']));
    expect(world.dialogOf(1004)?.path).toBe('mentor/monitor');

    await mentor.press('⬅️ Назад к потоку');

    expect(mentor.last().text).toContain(ACTIVE_TITLE);
    expect(labels()).toContain('👥 Студенты');
    expect(world.dialogOf(1004)?.path).toBe('stream/bridge');
  });
});

/**
 * E2E: Ментор — управление студентами через «Инструменты ментора».
 *
 * Путь: главное меню → «🛠️ Инструменты ментора» → «📋 Мои потоки»
 *       → карточка потока (беседа, см. ниже) → «👥 Студенты» (монитор)
 *       → действия со студентами. Здесь монитор открывается прямым кодом.
 *
 * Контракт «Диалог и Экран»: коды кнопок берутся отштампованными
 * из Api-записи предыдущего экрана (:~seq36 — как реальный клиент),
 * содержимое ответа ассертится по DialogResponse (notify и screen
 * разделены: реплика результата — notify, целевой экран — screen).
 */
describe('E2E: Ментор — управление студентами', () => {
  let app: TestApp;
  let transport: TestBotTransport;
  let mentor: U7BotActor;
  let tgId: number;

  beforeAll(async () => {
    app = await createTestApp('e2e-mentor');
    const appController = new AppController(SCHOOL_GROUP_URL);
    const learningController = new LearningController();
    const mentorController = new MentorController();
    transport = createTestBotTransport(app, [
      appController,
      learningController,
      mentorController,
    ]);
    mentor = await app.userByTelegramId(1004);
    tgId = mentor.user.view().telegramId;
  });

  beforeEach(() => {
    transport.reset();
  });

  afterAll(async () => {
    await app.cleanup();
  });

  /**
   * Список студентов активного потока ментора — прямым кодом монитора: путь
   * «карточка потока → «👥 Студенты»» живёт в беседе (e2e ниже), а монитор
   * остаётся экраном `mentor`.
   */
  async function openStudents() {
    await transport.handleStart(transport.makeBotContext(tgId));
    return transport.pressRaw(tgId, `mentor:monitor:students:${ACTIVE_STREAM}`);
  }

  // ── Диалог mark-abandoned ──

  test('ментор: ⛔ mark-abandoned → подтверждение → отмена → возврат к карточке', async () => {
    await openStudents();

    // 2. ⛔ на первом студенте → confirm-диалог
    const confirmResp = await transport.press(tgId, '⛔');

    // Диалог подтверждения с репликой-экраном
    expect(String(confirmResp.screen?.text)).toContain('Снять студента');
    expect(String(confirmResp.screen?.text)).not.toContain('Неизвестная');

    // Кнопки подтверждения/отмены
    const confirmBtns =
      confirmResp.screen?.keyboard?.rows.flat().map((b) => b.text) ?? [];
    expect(confirmBtns.some((t) => t.includes('Да'))).toBe(true);
    expect(confirmBtns.some((t) => t.includes('Отмена'))).toBe(true);

    // 3. Отмена → возврат к детальной карточке студента (monitor:detail)
    const cancelResp = await transport.press(tgId, 'Отмена');
    expect(String(cancelResp.screen?.text)).not.toContain('Неизвестная');
    expect(String(cancelResp.screen?.text)).toContain('Прогресс студента');
  });

  test('ментор: ⛔ mark-abandoned → подтвердить → студент отчислен', async () => {
    await openStudents();

    // 2. ⛔ на первом студенте → confirm-диалог → «⚠️ Да, неактивен»:
    //    реплика результата + delegate к списку студентов
    await transport.press(tgId, '⛔');
    const resultResp = await transport.press(tgId, 'Да, неактивен');
    expect(resultResp.notify?.text).toContain('снят с учёбы');
    expect(String(resultResp.screen?.text)).toContain('Студенты потока');
  });

  test('ментор: ✅ complete → выбрать «окончил» → подтвердить → студент завершён', async () => {
    await openStudents();

    // Дефолт — только активные; показываем всех (FR-8)
    await transport.press(tgId, 'Показать выбывших');

    // 2. 🔄 у перезавершаемого студента → выбор исхода
    const choiceResp = await transport.press(tgId, '🔄');
    expect(String(choiceResp.screen?.text)).toContain('Выберите исход');

    // 3. Выбираем «✅ окончил» (словарь меток stream) → confirm-диалог
    const confirmResp = await transport.press(tgId, '✅ окончил');
    expect(String(confirmResp.screen?.text)).toContain('окончил');

    // 4. Подтверждаем: реплика + delegate к списку
    const resultResp = await transport.press(tgId, 'Завершить');
    expect(resultResp.notify?.text).toContain('завершён');
    expect(String(resultResp.screen?.text)).toContain('Студенты потока');
  });

  test('ментор: карточка студента (detail) — видна с «Назад к списку»', async () => {
    await openStudents();

    // Карточка advanced-студента — только в режиме «все» (FR-8)
    await transport.press(tgId, 'Показать выбывших');

    // 2. Кликаем на кнопку-имя студента (monitor:detail)
    const detailResp = await transport.handleCallback(
      transport.makeBotContext(tgId, {
        callbackData: pressedCodeBy(transport, tgId, (c) =>
          c.includes('monitor:detail'),
        ),
      }),
    );

    const text = String(detailResp.screen?.text);
    expect(text).toContain('Прогресс студента');
    expect(text).toContain('Усидчивость');
    expect(text).toContain('Активность');

    // Кнопка «Назад к списку»
    const backBtn = lastScreen(transport, tgId)
      .keyboard?.rows.flat()
      .find((b) => b.text.includes('Назад к списку'));
    expect(backBtn).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════════
// Экранные ветки инструментов ментора (подменю, список потоков, программа,
// детали) — на производном мире со всеми статусами потоков.
// ═══════════════════════════════════════════════════════════════════════

const MGMT_ANCHOR = new Date('2026-10-01T12:00:00.000Z');

const MGMT_COURSE_ID = 'cb300001-0000-4000-8000-000000000001';
const MGMT_MODULE_ID = 'ab300001-0000-4000-8000-000000000001';
const MGMT_PROJECT_ID = 'bb300001-0000-4000-8000-000000000001';
const MGMT_LESSON_ID = 'cb300001-0000-4000-8000-000000000002';
const MGMT_STEP1_ID = 'db300001-0000-4000-8000-000000000001';
const MGMT_STEP2_ID = 'db300002-0000-4000-8000-000000000002';

const mgmtStreamId = (key: string): string =>
  deterministicUuid(`stream:${key}`);

const MGMT_TG = {
  mentor: 1004,
  otherMentor: 1009,
  mentorNoStreams: 1010,
  guest: 1201,
};

function mgmtMentor(key: string, name: string, telegramId: number): PersonDef {
  return {
    key,
    name,
    telegramId,
    roles: ['MENTOR', 'AUTHOR'],
    registeredAt: 'T-90d',
  };
}

const mgmtCourse = {
  key: 'course-mgmt',
  uuid: MGMT_COURSE_ID,
  title: 'Курс ментора',
  description: 'Курс для экранных ветвей инструментов ментора.',
  authorKey: 'dev',
  modules: [
    {
      key: 'mod-mgmt',
      uuid: MGMT_MODULE_ID,
      title: 'Модуль ментора',
      description: 'Модуль с одним проектом.',
      projects: [
        {
          key: 'proj-mgmt',
          uuid: MGMT_PROJECT_ID,
          title: 'Проект ментора',
          lessons: [
            {
              key: 'less-mgmt',
              uuid: MGMT_LESSON_ID,
              title: 'Урок ментора',
              steps: [
                {
                  key: 'step-one',
                  uuid: MGMT_STEP1_ID,
                  description: 'Первый шаг',
                  content: 'Тело первого шага.',
                },
                {
                  key: 'step-two',
                  uuid: MGMT_STEP2_ID,
                  description: 'Второй шаг',
                  content: 'Тело второго шага.',
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

/** Поток ментора `dev`; `foreign` — поток второго ментора. */
function mgmtStream(
  key: string,
  title: string,
  status: 'enrollment' | 'active' | 'completed' | 'archived',
  ownerKey = 'dev',
  extra: Partial<StreamDef> = {},
): StreamDef {
  return {
    key,
    uuid: mgmtStreamId(key),
    title,
    description: `Поток «${title}» для e2e экранов ментора.`,
    courseKey: 'course-mgmt',
    moduleKey: 'mod-mgmt',
    mentorKey: ownerKey,
    status,
    startedAt: 'T-20d',
    telegramGroupId: `-10099999999${key.length}`,
    ...extra,
  };
}

const MGMT_WORLD: WorldDefinition = {
  name: 'mentor-mgmt-screens',
  description: 'Потоки во всех статусах, чужой поток, поток без программы',
  anchorDate: MGMT_ANCHOR,
  mentors: ['dev', 'mentor2', 'mentor3'],
  persons: [
    mgmtMentor('dev', 'Ментор', MGMT_TG.mentor),
    mgmtMentor('mentor2', 'Второй ментор', MGMT_TG.otherMentor),
    mgmtMentor('mentor3', 'Ментор без потоков', MGMT_TG.mentorNoStreams),
    {
      key: 'guest',
      name: 'Гость',
      telegramId: MGMT_TG.guest,
      roles: ['GUEST'],
      registeredAt: 'T-90d',
    },
  ],
  courses: [mgmtCourse],
  streams: [
    mgmtStream('stream-enroll', 'Поток набора', 'enrollment'),
    mgmtStream('stream-live', 'Поток в обучении', 'active'),
    mgmtStream('stream-done', 'Поток завершён', 'completed'),
    mgmtStream('stream-archived', 'Поток в архиве', 'archived'),
    mgmtStream(
      'stream-nosnapshot',
      'Поток без программы',
      'enrollment',
      'dev',
      {
        contentSnapshot: [],
      },
    ),
    mgmtStream('stream-empty', 'Поток без деталей', 'enrollment', 'dev', {
      goal: '',
      result: '',
    }),
    mgmtStream('stream-foreign', 'Чужой поток', 'enrollment', 'mentor2'),
  ],
  students: [
    {
      key: 'stud-live',
      uuid: deterministicUuid('student:stud-live'),
      personKey: 'guest',
      streamKey: 'stream-live',
      enrolledAt: 'T-19d',
      status: 'active',
      currentStepKey: 'step-one',
      steps: [{ stepKey: 'step-one', status: 'issued', issuedAt: 'T-18d' }],
    } satisfies StudentDef,
  ],
};

describe('E2E: инструменты ментора — экранные ветки', () => {
  let app: TestApp;
  let transport: TestBotTransport;

  beforeAll(async () => {
    app = await createTestApp('mentor-mgmt-screens', MGMT_WORLD);
    transport = createTestBotTransport(app, [
      new AppController(SCHOOL_GROUP_URL),
      new CourseBridgeController(new Handoffs()),
      new LearningController(),
      new MentorController(),
    ]);
  });

  beforeEach(() => {
    transport.reset();
  });

  afterAll(async () => {
    await app.cleanup();
  });

  // ── Хелперы ──

  const textOf = (response: DialogResponse): string =>
    String(response.screen?.text ?? '');

  const notifyOf = (response: DialogResponse): string =>
    String(response.notify?.text ?? '');

  /** Крафтовый адрес с актуальным штампом свежего экрана. */
  async function craft(tgId: number, rawCode: string): Promise<DialogResponse> {
    await transport.handleStart(transport.makeBotContext(tgId));
    return transport.pressRaw(tgId, rawCode);
  }

  /** /start → подменю → «Мои потоки». */
  async function openMyStreams(tgId: number): Promise<DialogResponse> {
    await transport.handleStart(transport.makeBotContext(tgId));
    await transport.press(tgId, 'Инструменты ментора');
    return transport.press(tgId, 'Мои потоки');
  }

  // ── Доступ к подменю ──

  test('P4-02: у гостя в главном меню нет кнопки «Инструменты ментора»', async () => {
    const welcome = await transport.handleStart(
      transport.makeBotContext(MGMT_TG.guest),
    );

    expect(
      Screen.of(welcome)
        .texts()
        .some((t) => t.includes('Инструменты ментора')),
    ).toBe(false);
    expect(Screen.of(welcome).texts()).toContain('📖 Курсы');
  });

  test('P4-03: гость по прямому адресу подменю — экран «нет доступа»', async () => {
    const response = await craft(MGMT_TG.guest, 'mentor:submenu:start');

    expect(textOf(response)).toContain(
      'У вас нет доступа к инструментам ментора',
    );
  });

  // ── Список потоков ──

  test('P4-05: переключатели завершённых и архивных потоков', async () => {
    const fresh = await openMyStreams(MGMT_TG.mentor);
    expect(Screen.of(fresh).texts()).toContain('🟢 Вкл. завершённые');
    expect(Screen.of(fresh).texts()).toContain('⚫ Вкл. архивированные');
    expect(
      Screen.of(fresh)
        .texts()
        .some((t) => t.includes('Поток набора')),
    ).toBe(true);
    expect(
      Screen.of(fresh)
        .texts()
        .some((t) => t.includes('Поток в обучении')),
    ).toBe(true);
    expect(
      Screen.of(fresh)
        .texts()
        .some((t) => t.includes('Поток завершён')),
    ).toBe(false);

    const withCompleted = await transport.press(
      MGMT_TG.mentor,
      'Вкл. завершённые',
    );
    expect(
      Screen.of(withCompleted)
        .texts()
        .some((t) => t.includes('Поток завершён')),
    ).toBe(true);
    expect(
      Screen.of(withCompleted)
        .texts()
        .some((t) => t.includes('Поток в архиве')),
    ).toBe(false);
    expect(Screen.of(withCompleted).texts()).toContain(
      '⚫ Вкл. архивированные',
    );
    expect(Screen.of(withCompleted).texts()).not.toContain(
      '🟢 Вкл. завершённые',
    );

    const all = await transport.press(MGMT_TG.mentor, 'Вкл. архивированные');
    expect(
      Screen.of(all)
        .texts()
        .some((t) => t.includes('Поток завершён')),
    ).toBe(true);
    expect(
      Screen.of(all)
        .texts()
        .some((t) => t.includes('Поток в архиве')),
    ).toBe(true);
    expect(Screen.of(all).texts()).not.toContain('⚫ Вкл. архивированные');
  });

  test('P4-06: у ментора нет потоков — «У вас пока нет потоков»', async () => {
    const response = await openMyStreams(MGMT_TG.mentorNoStreams);

    expect(textOf(response)).toContain('У вас пока нет потоков');
    expect(Screen.of(response).texts()).toContain('🔙 Назад');
  });

  test('P4-07: сбой чтения потоков — реплика warn, а не экран списка', async () => {
    // Бот читает <dbDir>/streams/streams.json (в фикстурах есть и legacy-копия)
    const file = `${app.fixtures.dbDir}/streams/streams.json`;
    const original = await Bun.file(file).text();
    try {
      await Bun.write(file, '{{{ not json');

      await transport.handleStart(transport.makeBotContext(MGMT_TG.mentor));
      await transport.press(MGMT_TG.mentor, 'Инструменты ментора');
      const response = await transport.press(MGMT_TG.mentor, 'Мои потоки');

      expect(response.notify?.kind).toBe('warn');
      expect(notifyOf(response)).toContain('Произошла ошибка');
    } finally {
      await Bun.write(file, original);
    }
  });

  // ── /cancel вне диалога ──

  test('P4-52: /cancel без активного диалога — короткое меню', async () => {
    await transport.handleStart(transport.makeBotContext(MGMT_TG.mentor));

    const response = await transport.handleCancel(
      transport.makeBotContext(MGMT_TG.mentor),
    );

    expect(textOf(response)).toContain('Главное меню');
  });

  // P4-49: ветка стори недостижима — бот принимает только текстовые
  // сообщения (подписка message:text), так же в v0.2.6.
});
