import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from 'bun:test';
import {
  GetMyReviewUcDef,
  PeerReviewModuleDef,
} from '@u7-scl/domain/peer-review/contract';
import { testTrace } from 'dmg-core/testing';
import { AppController } from '../../src/controllers/app/app-controller';
import { PeerReviewController } from '../../src/controllers/peer-review/controller';
import { Routes } from '../../src/controllers/shared/routes';
import {
  completeStudent,
  dropStudent,
  makeStudentActive,
} from '../helpers/student-fate';
import { createTestApp, type TestApp } from '../helpers/test-app';
import {
  createTestBotTransport,
  pressedCode,
  type TestBotTransport,
} from '../helpers/test-bot-transport';
import { waitUntil } from '../helpers/wait-until';

/**
 * E2E «Судьба субъекта — написание» (Фаза 6, задача 2): сквозной путь
 * субъекта от события судьбы до перезаписи отзыва.
 *
 *   student.completed → кампания (адресация v4) → код «Окно отзывов»
 *   (тот же несут живые приглашения в чатах) → S03 (шапка, дни, ✅ нет) →
 *   короткий текст — переспрос → корректный ввод → S06 (✅ появился) →
 *   перезапись S04 (текст заменён).
 *
 * Один сквозной тест: сценарий stateful по природе (каждый шаг жмёт
 * кнопку предыдущего экрана — как реальный клиент).
 */

const STREAM_ID = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1'; // «JS Core — Поток 2»
const STREAM_TITLE = 'JS Core — Поток 2';
const SUBJECT_TG = 1007; // «Марина» — субъект новой кампании
const SUBJECT_USER_ID = '77777777-7777-4777-8777-777777777777';
const MENTOR_TG = 1004; // «Ментор» — ментор потока и адресат
const MENTOR_USER_ID = '44444444-4444-4444-4444-444444444444';
// «Олег» — соученик субъекта; тест 3: субъект «забросил»
// (у Андрея 333 уже есть фикстурная кампания c1a11111 — идемпотентность ER)
const DROPPED_TG = 1008;
const DROPPED_STUDENT_ID = 'f2f2f2f2-f2f2-f2f2-f2f2-f2f2f2f2f2f2';
const DROPPED_USER_ID = '88888888-8888-4888-8888-888888888888';

const GOOD_TEXT = 'Ментор спокойно разбирал мои ошибки и не давал застрять.';
const GOOD_TEXT_2 = 'Вторая правка: ментор был внимателен к деталям.';

describe('E2E peer-review: судьба субъекта — написание', () => {
  let app: TestApp;
  let transport: TestBotTransport;

  beforeAll(async () => {
    app = await createTestApp('pr-campaign');
    transport = createTestBotTransport(app, [new PeerReviewController()]);
  });

  afterAll(async () => {
    await app.cleanup();
  });

  test('событие судьбы → кампания → S03 → ввод → S06 → перезапись S04', async () => {
    // ── 1. Событие судьбы: завершил и прошел ──
    await completeStudent(app, {
      callerTelegramId: MENTOR_TG,
      streamId: STREAM_ID,
      studentId: 'f1f1f1f1-f1f1-f1f1-f1f1-f1f1f1f1f1f1',
      outcome: 'advanced',
    });

    // ── 2. Кампания создана событием судьбы ──
    await waitUntil(async () =>
      Boolean(
        await app.reviewCampaignRepo.findBySubject(STREAM_ID, SUBJECT_USER_ID),
      ),
    );
    const campaign = (await app.reviewCampaignRepo.findBySubject(
      STREAM_ID,
      SUBJECT_USER_ID,
    ))!;

    // ── 3. Код «Окно отзывов» → S03 ──
    // Сессию открывает /start: приглашений в чате больше нет
    await transport.handleStart(transport.makeBotContext(SUBJECT_TG));
    const s03 = await transport.pressRaw(
      SUBJECT_TG,
      Routes.peerReview.campaignList(campaign.uuid),
    );
    expect(String(s03.screen?.text)).toContain(STREAM_TITLE);
    expect(String(s03.screen?.text)).toContain('О ком расскажешь?');
    expect(String(s03.screen?.text)).toContain(
      'Ты завершил обучение в этом потоке',
    );
    // Развёрнутые метрики: окно свежесозданной кампании — 7 дней
    expect(String(s03.screen?.text)).toContain('Написано отзывов: 0 из 3');
    expect(String(s03.screen?.text)).toContain('Осталось времени: 7 дн');
    const s03buttons = s03.screen?.keyboard?.rows.flat() ?? [];
    // Адресация v4: соученики (333, 888) + ментор, ✅ ещё нет
    expect(s03buttons.map((b) => b.text)).toEqual([
      'Одногруппник — Андрей',
      'Одногруппник — Олег',
      'Ментор — Алексей',
      '↩️ Мои отзывы',
    ]);

    // ── 4. Выбор ментора → S05 (подсказка по исходу автора) ──
    // Код кнопки — отштампованный транспорт-рендер последнего экрана
    const mentorBtnCode = pressedCode(
      transport,
      SUBJECT_TG,
      'Ментор — Алексей',
    );
    const s05 = await transport.handleCallback(
      transport.makeBotContext(SUBJECT_TG, { callbackData: mentorBtnCode }),
    );
    // шапка-ориентир: о каком потоке отзыв
    expect(String(s05.screen?.text)).toContain('✍️ *Отзыв — поток «');
    expect(String(s05.screen?.text)).toContain(
      'Предлагаем разделить отзыв на две части',
    );
    expect(String(s05.screen?.text)).toContain('что помогало учиться');
    expect(String(s05.screen?.text)).toContain('Моя рекомендация студентам:');
    // Принципы — общий блок экранов ввода + кнопки справки
    expect(String(s05.screen?.text)).toContain('Характеризуй навыки');
    // код кнопок — из отштампованного транспорт-рендера (pressedCode)
    expect(pressedCode(transport, SUBJECT_TG, 'Как писать отзыв')).toStartWith(
      'peer-review:campaign:how:',
    );
    // «Назад» при нескольких адресатах — в список кампании
    expect(pressedCode(transport, SUBJECT_TG, '↩️ Назад')).toStartWith(
      'peer-review:campaign:list:',
    );

    // справка — инфо-сообщение, экран и ввод не трогаются
    const how = await transport.press(SUBJECT_TG, 'Как писать отзыв');
    expect(String(how.notify?.text ?? '')).toContain('Как писать отзыв');
    expect(String(how.notify?.text ?? '')).toContain(
      'Экран ввода остаётся активным',
    );
    expect(how.screen).toBeUndefined();

    expect(s05.awaitInput).toBeDefined();

    // ── 5. Короткий текст — переспрос, контекст не теряется ──
    const warn = await transport.handleMessage(
      transport.makeBotContext(SUBJECT_TG, { text: 'коротко' }),
    );
    expect(String(warn.notify?.text ?? warn.screen?.text)).toContain(
      'Отзыв — от 10 символов',
    );
    expect(transport.dialogOf(SUBJECT_TG)?.input?.context).toEqual({
      campaignId: expect.any(String),
      recipientId: MENTOR_USER_ID,
    });

    // ── 6. Корректный ввод → S06: ✅ появился у ментора ──
    const s06 = await transport.handleMessage(
      transport.makeBotContext(SUBJECT_TG, { text: GOOD_TEXT }),
    );
    // инфо-сообщение о результате — поверх нового экрана-родителя
    expect(String(s06.notify?.text ?? '')).toContain(
      '✅ Отзыв о Алексей сохранён',
    );
    // экран-родитель: список кампании (несколько адресатов)
    expect(String(s06.screen?.text)).toContain('О ком расскажешь?');
    // Финализация: старый экран ввода закрыт edit'ом (без клавиатуры),
    // новый экран и инфо — отдельными сообщениями внизу чата:
    // после текста пользователя всё актуальное видно без прокрутки
    const lastEdit = transport.api.editedMessages.at(-1);
    expect(lastEdit?.text).toContain('отзыв о Алексей отправлен');
    expect(lastEdit?.keyboard).toBeUndefined();
    const lastSent = transport.api.sentMessages.at(-1);
    expect(lastSent?.text).toContain('О ком расскажешь?');
    expect(String(s06.screen?.text)).not.toContain('сохранён');
    const s06buttons = s06.screen?.keyboard?.rows.flat() ?? [];
    expect(s06buttons.map((b) => b.text)).toEqual([
      'Одногруппник — Андрей',
      'Одногруппник — Олег',
      '✅Ментор — Алексей',
      '↩️ Мои отзывы',
    ]);

    // ── 7. Перезапись: клик ✅ ментора → S04 с текущим текстом ──
    const rewriteBtnCode = pressedCode(
      transport,
      SUBJECT_TG,
      '✅Ментор — Алексей',
    );
    const s04 = await transport.handleCallback(
      transport.makeBotContext(SUBJECT_TG, {
        callbackData: rewriteBtnCode,
      }),
    );
    expect(String(s04.screen?.text)).toContain('Ты уже писал');
    expect(String(s04.screen?.text)).toContain('о Алексей');
    expect(String(s04.screen?.text)).toContain(
      '«Ментор спокойно разбирал мои ошибки и не давал застрять',
    );
    expect(String(s04.screen?.text)).toContain('он заменит текущий');
    expect(s04.screen?.keyboard?.rows.flat()[0]?.text).toBe('↩️ Назад');

    // ── 8. Новый текст заменяет старый ──
    const s06b = await transport.handleMessage(
      transport.makeBotContext(SUBJECT_TG, { text: GOOD_TEXT_2 }),
    );
    expect(String(s06b.notify?.text ?? '')).toContain(
      '✏️ Отзыв о Алексей обновлён',
    );
    expect(String(s06b.screen?.text)).toContain('О ком расскажешь?');

    const subject = await app.userByTelegramId(SUBJECT_TG);
    const storedCampaign = await app.reviewCampaignRepo.findBySubject(
      STREAM_ID,
      SUBJECT_USER_ID,
    );
    const res = await app.apiApp.dispatch(
      PeerReviewModuleDef,
      GetMyReviewUcDef.command({
        campaignId: storedCampaign!.uuid,
        recipientId: MENTOR_USER_ID,
      }),
      subject,
      testTrace(),
    );
    if (!res.ok) throw new Error(res.error.code);
    expect(res.value.found).toBe(true);
    expect(res.value.text).toBe(GOOD_TEXT_2);
  });

  // Продолжение кампании из предыдущего теста (stateful-сценарий):
  // отзыв ментору уже сохранён — 1/3, ✅ у ментора.
  test('несколько адресатов: одногруппник — выбор из списка, метрики 1/3 → 2/3', async () => {
    // ── Хаб: карточка кампании с прогрессом 1/3 ──
    const hub = await transport.press(SUBJECT_TG, '↩️ Мои отзывы');
    expect(String(hub.screen?.text)).toContain('💬 *Мои отзывы*');
    expect(String(hub.screen?.text)).toContain('Метрики: 1/3');
    expect(String(hub.screen?.text)).toContain('Ты завершил обучение');

    // ── Карточка кампании → S03: ✅ у ментора, одногруппники без ✅ ──
    const s03 = await transport.press(SUBJECT_TG, 'Поток «');
    expect(String(s03.screen?.text)).toContain('Написано отзывов: 1 из 3');
    expect(s03.screen?.keyboard?.rows.flat().map((b) => b.text)).toEqual([
      'Одногруппник — Андрей',
      'Одногруппник — Олег',
      '✅Ментор — Алексей',
      '↩️ Мои отзывы',
    ]);

    // ── Одногруппник → S05: подсказка с именем адресата ──
    const s05 = await transport.press(SUBJECT_TG, 'Андрей');
    const s05Text = String(s05.screen?.text);
    expect(s05Text).toContain('`Отзыв для {Имя}:`');
    expect(s05Text).toContain('расскажи, как Андрей');
    expect(s05Text).toContain('`Как с ним работать:`');
    expect(s05.awaitInput).toBeDefined();

    // ── Ввод → инфо + S03: 2/3, ✅ у Андрея и у ментора ──
    const s06 = await transport.handleMessage(
      transport.makeBotContext(SUBJECT_TG, {
        text: 'Андрей задавал точные вопросы на созвонах и помогал команде не буксовать.',
      }),
    );
    expect(String(s06.notify?.text ?? '')).toContain(
      '✅ Отзыв о Андрей сохранён',
    );
    expect(String(s06.screen?.text)).toContain('Написано отзывов: 2 из 3');
    expect(s06.screen?.keyboard?.rows.flat().map((b) => b.text)).toEqual([
      '✅Одногруппник — Андрей',
      'Одногруппник — Олег',
      '✅Ментор — Алексей',
      '↩️ Мои отзывы',
    ]);
  });

  // Живое окно «забросил»: адресат только ментор — автопровал
  // в экран ввода, минуя список (правило «выбор без выбора»).
  test('dropped: автопровал единственного адресата → ввод → сохранение → хаб', async () => {
    // ── 1. Судьба: Андрей забросил учёбу (UC drop-student от студента) ──
    await makeStudentActive(app, DROPPED_STUDENT_ID);
    await dropStudent(app, {
      studentTelegramId: DROPPED_TG,
      streamId: STREAM_ID,
      studentId: DROPPED_STUDENT_ID,
    });

    // ── 2. Кампания создана событием судьбы ──
    await waitUntil(async () =>
      Boolean(
        await app.reviewCampaignRepo.findBySubject(STREAM_ID, DROPPED_USER_ID),
      ),
    );
    const campaign = (await app.reviewCampaignRepo.findBySubject(
      STREAM_ID,
      DROPPED_USER_ID,
    ))!;

    // ── 3. Код кампании → сразу S05 (список не показывается) ──
    await transport.handleStart(transport.makeBotContext(DROPPED_TG));
    const s05 = await transport.pressRaw(
      DROPPED_TG,
      Routes.peerReview.campaignList(campaign.uuid),
    );
    const s05Text = String(s05.screen?.text);
    expect(s05Text).toContain('✍️ *Отзыв — поток «');
    // Подсказка пары «забросил → о менторе»
    expect(s05Text).toContain('`Отзыв для ментора:`');
    expect(s05Text).toContain('почему забросил');
    expect(s05Text).toContain('`Следует ожидать от курса:`');
    expect(s05.awaitInput).toBeDefined();
    // «Назад» при единственном адресате — в хаб
    expect(s05.screen?.keyboard?.rows.flat()[0]?.text).toBe('↩️ Мои отзывы');

    // ── 4. Ввод → инфо + возврат в хаб (родитель единственного адресата) ──
    const done = await transport.handleMessage(
      transport.makeBotContext(DROPPED_TG, {
        text: 'Ментор быстро отвечал на вопросы, но мне не хватило времени на учёбу.',
      }),
    );
    expect(String(done.notify?.text ?? '')).toContain(
      '✅ Отзыв о Алексей сохранён',
    );
    const hubText = String(done.screen?.text);
    expect(hubText).toContain('💬 *Мои отзывы*');
    expect(hubText).toContain('Ты покинул обучение');
    expect(hubText).toContain('Метрики: 1/1');
  });
});

// ═══ Кампания: константы стенда «Андрея» ═══

const SCHOOL_GROUP_URL = 'https://t.me/u7_school_group';
const ANDREY_TG = 1003;
const ANDREY_USER_ID = '33333333-3333-3333-3333-333333333333';
const LIVE_CAMPAIGN_ID = 'c1a11111-1111-4111-8111-111111111111';
const CANDIDATE_USER_ID = '22222222-2222-2222-2222-222222222222';

// ═══ Кампания: ошибочные пути экранов (фикстурная кампания «Андрея») ═══

describe('E2E peer-review: ошибочные пути кампании', () => {
  let app: TestApp;
  let clock: NonNullable<TestApp['clock']>;
  let transport: TestBotTransport;

  beforeAll(async () => {
    // Часы на якорь мира: фикстурная кампания c1a11111 жива (окно T+5d)
    app = await createTestApp('pr-campaign-errors', undefined, { clock: {} });
    if (!app.clock) throw new Error('ожидались управляемые часы');
    clock = app.clock;
    transport = createTestBotTransport(app, [
      new AppController(SCHOOL_GROUP_URL),
      new PeerReviewController(),
    ]);
  });

  beforeEach(async () => {
    // Свежий /start: штамп кнопок текущего экрана — для крафтовых кодов
    transport.reset();
    await transport.handleStart(transport.makeBotContext(ANDREY_TG));
  });

  afterAll(async () => {
    await app.cleanup();
  });

  test('P6-22: кампании нет в БД — «Кампания не найдена» и возврат в хаб', async () => {
    const response = await transport.pressRaw(
      ANDREY_TG,
      `peer-review:campaign:list:${crypto.randomUUID()}`,
    );
    expect(String(response.screen?.text)).toContain('Кампания не найдена');
    expect(response.screen?.keyboard?.rows.flat()[0]?.text).toBe(
      '↩️ Мои отзывы',
    );
  });

  test('P6-26: адресат вне списка кампании — «Адресат недоступен»', async () => {
    const response = await transport.pressRaw(
      ANDREY_TG,
      `peer-review:campaign:open:${LIVE_CAMPAIGN_ID}:${CANDIDATE_USER_ID}`,
    );
    expect(String(response.screen?.text)).toContain('Адресат недоступен');
    expect(response.screen?.keyboard?.rows.flat()[0]?.text).toBe(
      '↩️ Мои отзывы',
    );
  });

  test('P6-28: неизвестный campaign:* — «Неизвестная команда»', async () => {
    const response = await transport.pressRaw(
      ANDREY_TG,
      `peer-review:campaign:foo:${LIVE_CAMPAIGN_ID}`,
    );
    expect(String(response.screen?.text)).toContain('Неизвестная команда');
  });

  // P6-33 («текст на экране без контекста ввода») — ветка стори недостижима:
  // BotTransport перехватывает текст вне ввода подсказкой и не зовёт
  // handleMessage стори (P1-33 покрыт в transport.e2e.test.ts).

  test('P6-30: текст длиннее 3500 символов — предупреждение, ввод сохранён', async () => {
    await transport.pressRaw(
      ANDREY_TG,
      `peer-review:campaign:open:${LIVE_CAMPAIGN_ID}:${MENTOR_USER_ID}`,
    );
    const response = await transport.sendText(ANDREY_TG, 'а'.repeat(3501));
    expect(String(response.notify?.text ?? '')).toContain('3500 символов');
    expect(String(response.notify?.text ?? '')).toContain('сократи отзыв');
    // Контекст ввода не потерян — следующее сообщение снова попадёт в отзыв
    expect(transport.dialogOf(ANDREY_TG)?.input?.context).toEqual({
      campaignId: LIVE_CAMPAIGN_ID,
      recipientId: MENTOR_USER_ID,
    });
  });

  test('P6-35: кампания исчезла, пока писали — короткая реплика домена', async () => {
    const campaignsPath = app.fixtures.peerReview.campaigns;
    const original = await Bun.file(campaignsPath).text();
    await transport.pressRaw(
      ANDREY_TG,
      `peer-review:campaign:open:${LIVE_CAMPAIGN_ID}:${MENTOR_USER_ID}`,
    );
    try {
      // Гонка: кампанию удалили между экраном ввода и отправкой текста
      const rows = (JSON.parse(original) as Array<{ uuid: string }>).filter(
        (c) => c.uuid !== LIVE_CAMPAIGN_ID,
      );
      await Bun.write(campaignsPath, JSON.stringify(rows, undefined, 2));

      const response = await transport.sendText(
        ANDREY_TG,
        'Ментор подробно разбирал мои решения и не давал буксовать.',
      );
      expect(String(response.notify?.text ?? '')).toContain(
        'Кампания отзывов не найдена',
      );
      expect(response.screen).toBeUndefined();
    } finally {
      await Bun.write(campaignsPath, original);
    }
  });

  test('P6-34: окно закрылось, пока писали — финализация и экран-заглушка', async () => {
    await transport.pressRaw(
      ANDREY_TG,
      `peer-review:campaign:open:${LIVE_CAMPAIGN_ID}:${MENTOR_USER_ID}`,
    );
    // Окно (7 сут.) истекло за время написания текста
    clock.advance(8 * 24 * 60 * 60 * 1000);

    const response = await transport.sendText(
      ANDREY_TG,
      'Ментор подробно разбирал мои решения и не давал буксовать.',
    );
    expect(String(response.finalize?.text ?? '')).toContain(
      'Окно закрылось — отзыв о Алексей не отправлен',
    );
    expect(String(response.screen?.text)).toContain(
      'Возможность написать отзыв уже закрыта',
    );
    expect(response.screen?.keyboard?.rows.flat()[0]?.text).toBe(
      '↩️ Мои отзывы',
    );
  });
});
