import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  GetQuestionnairesByUserUcDef,
  QuestionnaireModuleDef,
  type QuestionnaireView,
} from '@u7-scl/domain/questionnaire/contract';
import type { WishStatus } from '@u7-scl/domain/wish/testing';
import { expectOk, testTrace } from 'dmg-core/testing';
import { type UiChatPerson, UiChatWorld } from '../helpers/ui-chat-world';
import { waitUntil } from '../helpers/wait-until';
import { CORE_EDUCATION_WORLD, type WorldDefinition } from '../worlds';

// Желание на анкетный курс в беседе: мир `core-education` на боевой сборке
// `OpenSchoolBot`, человек нажимает «Хочу» в карточке курса или на экране
// желания и попадает на «Приглашение» анкеты. Тексты экранов анкеты — тесты
// её вида и кода, здесь — вход, возврат на экран-источник, продолжение и
// реакции желания на закрытие анкеты.

const GUEST_TG = 1001;

/** Курс с анкетой из трёх вопросов: одиночный, текстовый, множественный. */
const POOL_COURSE_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const POOL_CARD = 'Тест. Курс';
/** Курс без пула анкеты: желание фиксируется сразу. */
const INSTANT_COURSE_ID = 'fafafafa-baba-4aba-8aba-babababababa';
const INSTANT_CARD = 'Основы программирования';

const WANT = '🎓 Хочу пройти курс';
const MY_WISH = '🎯 Моё желание';
const BEGIN = '▶️ Начать анкету';
const RECONSIDER = '🙅 Я передумал';
const RESUME = '▶️ Продолжить анкету';
const NEXT = 'След. ▶️';
const TO_COURSE = '🎓 К курсу';
const ABANDON = '⏹ Прервать анкету';
/** Кнопки вариантов — номера по порядку пула: опыт «Новичок»/«Средний», формат «Вечером»/«Выходные». */
const NOVICE = '1';
const MIDDLE = '2';
const EVENING = '1';
const WEEKEND = '2';
/** Команда беседы: уводит с экрана анкеты без прерывания анкеты (автокнопки «Назад» на экране нет). */
const BACK = '/back';
const CANCEL_WISH = '🗑️ Отменить желание';
const PREV = '◀️ Пред.';
const SKIP = '⏭️ Пропустить';
/** Нажатие по кнопке прошлого вида живого экрана: экран перечитывается на месте (текст беседы dmg-ui, `CONVERSATION_TEXTS.stale`). */
const STALE_SCREEN = 'Экран обновился.';
const TRIM_WARNING = 'текст обрезан по лимиту мессенджера';

/** Настоящий пул курса «UX/UI Дизайн с нуля»: 11 вопросов, «Другое» и условная ветка. */
const UX_COURSE_ID = '29adc3be-873e-47ec-aa30-61f5e6e25d4e';
const UX_CARD = 'UX/UI Дизайн с нуля';
/** Вариант «Другое» — шестой в `how_found` и `interest_reason`. */
const OTHER = '6';
/** Маршрут до ответа на `intensity` — 8 вопросов; ветка `base` — 10, `intensive` — 9 (домен, `getProgress`). */
const UX_INTENSITY_INDEX = 7;

/** Ожидание «ничего не придёт» — у подставного Telegram нет события «тишина». */
const QUIET_MS = 200;

const GUEST_UUID = '11111111-1111-1111-1111-111111111111';
const WISH_AT = Date.UTC(2026, 8, 20, 12, 0, 0);

/** Мир, где у Гостя уже есть выраженное желание на курс с анкетой (оно старше пула). */
const WISHED: WorldDefinition = {
  ...CORE_EDUCATION_WORLD,
  name: 'wish-questionnaire-wished',
  description: 'core-education с выраженным желанием Гостя на курс с анкетой',
  wishes: [
    {
      uuid: 'aa000001-0000-4000-8000-000000000001',
      userId: GUEST_UUID,
      target: { kind: 'course', courseId: POOL_COURSE_ID },
      status: 'expressed',
      createdAt: WISH_AT,
      updatedAt: WISH_AT,
      version: 0,
    },
  ],
};

describe('желание на анкетный курс (беседа)', () => {
  let world: UiChatWorld;
  let guest: UiChatPerson;

  beforeEach(async () => {
    world = await UiChatWorld.create('wish-questionnaire-chat');
    guest = world.person(GUEST_TG);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  // ── Хелперы ──

  /** Карточка курса: меню → «Курсы» → листание, пока в тексте нет названия. */
  const openCard = async (
    person: UiChatPerson,
    title: string,
  ): Promise<void> => {
    await person.say('/start');
    await person.press('📖 Курсы');
    for (let step = 0; step < 8; step += 1) {
      if (person.place().text.includes(title)) return;
      await person.press('След. курс ▶️');
    }
    throw new Error(`карточка «${title}» не найдена`);
  };

  const userOf = async (telegramId: number) =>
    world.app.userByTelegramId(telegramId);

  const wishStatuses = async (
    telegramId: number,
    courseId: string,
  ): Promise<WishStatus[]> => {
    const { user } = await userOf(telegramId);
    const wishes = await world.app.wishRepo.findAllByUserAndTarget(user.uuid, {
      kind: 'course',
      courseId,
    });
    return wishes.map((wish) => wish.snapshot().status);
  };

  /** Реакции `confirm-wish` и `abandon-wish` асинхронны: ждём статус, не спим. */
  const waitWish = async (
    status: WishStatus,
    courseId = POOL_COURSE_ID,
    telegramId = GUEST_TG,
  ): Promise<void> => {
    await waitUntil(async () =>
      (await wishStatuses(telegramId, courseId)).includes(status),
    );
    expect(await wishStatuses(telegramId, courseId)).toContain(status);
  };

  /** Стандартные анкеты человека по курсу — что считает домен. */
  const questionnaires = async (
    telegramId = GUEST_TG,
    courseId = POOL_COURSE_ID,
  ): Promise<QuestionnaireView[]> => {
    const caller = await userOf(telegramId);
    return expectOk(
      await world.app.apiApp.dispatch(
        QuestionnaireModuleDef,
        GetQuestionnairesByUserUcDef.command({
          userId: caller.user.uuid,
          kind: 'standard',
          courseId,
        }),
        caller,
        testTrace(),
      ),
    );
  };

  const onlyQuestionnaire = async (
    courseId = POOL_COURSE_ID,
  ): Promise<QuestionnaireView> => {
    const list = await questionnaires(GUEST_TG, courseId);
    expect(list).toHaveLength(1);
    const [one] = list;
    if (one === undefined) throw new Error('анкеты нет');
    return one;
  };

  /** Текст приглашения — из пула открытой анкеты (так его выбрал домен). */
  const inviteTextOf = async (): Promise<string> => {
    const open = (await questionnaires()).find(
      (one) => one.status === 'in_progress',
    );
    const text = open?.questionPool.inviteText;
    if (text === undefined)
      throw new Error('у открытой анкеты нет приглашения');
    return text;
  };

  const said = (person: UiChatPerson, words: string): boolean =>
    person.lines().some((line) => line.text.includes(words));

  /** Кнопка живого места по подписи: данные нажатия и сообщение. */
  const buttonOf = (person: UiChatPerson, label: string) => {
    const line = person.place();
    const button = line.keyboard.flat().find((one) => one.text === label);
    if (button === undefined || !('callback_data' in button)) {
      throw new Error(`нет кнопки «${label}»`);
    }
    return { line, data: button.callback_data };
  };

  /** Желание на курс с анкетой с его карточки: человек на «Приглашении». */
  const wantFromCard = async (
    person: UiChatPerson = guest,
    card = POOL_CARD,
  ): Promise<void> => {
    await openCard(person, card);
    await person.press(WANT);
  };

  /** Тело «Приглашения»: текст пула без `/cancel`, кнопки входа и отказа. */
  const expectInvitation = async (person: UiChatPerson): Promise<void> => {
    expect(person.place().text).toContain(await inviteTextOf());
    expect(person.place().text).not.toContain('/cancel');
    expect(person.labels()).toEqual(
      expect.arrayContaining([BEGIN, RECONSIDER]),
    );
  };

  /** Ответы на три вопроса пула: одиночный, текст, множественный. */
  const answerAll = async (person: UiChatPerson = guest): Promise<void> => {
    await person.press(BEGIN);
    await person.press(MIDDLE);
    await person.say('Хочу стать разработчиком');
    await person.press(EVENING);
    await person.press(WEEKEND);
    await person.press(NEXT);
  };

  /** Подписи кнопок живого места рядами. */
  const rows = (person: UiChatPerson): string[][] =>
    person.place().keyboard.map((row) => row.map((button) => button.text));

  /** Сообщения бота в чате с данным номером сообщения. */
  const lineById = (person: UiChatPerson, messageId: number) => {
    const line = person.lines().find((one) => one.message_id === messageId);
    if (line === undefined) throw new Error(`нет сообщения ${messageId}`);
    return line;
  };

  const hasButtons = (person: UiChatPerson, messageId: number): boolean =>
    lineById(person, messageId)
      .keyboard.flat()
      .some((button) => 'callback_data' in button);

  /** Ответы анкеты по кодам вопросов. */
  const codesOf = (view: QuestionnaireView): string[] =>
    view.answers.map((answer) => answer.questionCode);

  /** Один вопрос пула «UX/UI» ответом «первый вариант» (множественный — с «След.», текстовый — сообщением). */
  const answerFirst = async (person: UiChatPerson): Promise<void> => {
    const text = person.place().text;
    if (text.includes('Напиши ответ сообщением.')) {
      await person.say('Хочу освоить профессию');
    } else if (text.includes('Можно несколько')) {
      await person.press('1');
      await person.press(NEXT);
    } else {
      await person.press('1');
    }
  };

  /** Ответить на вопросы «UX/UI» подряд, пока человек не окажется на вопросе `count + 1`. */
  const answerUxTo = async (
    person: UiChatPerson,
    count: number,
  ): Promise<void> => {
    for (let done = 0; done < count; done += 1) await answerFirst(person);
  };

  /** Дойти до итога анкеты: первый вариант везде, где спрашивают. */
  const answerUxToEnd = async (person: UiChatPerson): Promise<void> => {
    for (let step = 0; step < 12; step += 1) {
      if (person.place().text.includes('✅ Анкета завершена')) return;
      await answerFirst(person);
    }
    throw new Error('анкета не завершилась за 12 вопросов');
  };

  /** Малый пул: человек на «Вопрос 1 из 3». */
  const beginPool = async (): Promise<void> => {
    await wantFromCard();
    await guest.press(BEGIN);
  };

  // ── Вход ──

  describe('вход', () => {
    test('«Хочу» в карточке курса с анкетой — одно сообщение: «Приглашение» без /cancel; желание pending; других сообщений нет', async () => {
      await openCard(guest, POOL_CARD);
      const before = guest.lines().length;

      await guest.press(WANT);
      await waitUntil(() => guest.labels().includes(BEGIN));
      await Bun.sleep(QUIET_MS);

      await expectInvitation(guest);
      expect(guest.lines()).toHaveLength(before);
      expect(said(guest, 'Для вас подготовлена анкета')).toBe(false);
      expect(await wishStatuses(GUEST_TG, POOL_COURSE_ID)).toEqual(['pending']);
      expect((await onlyQuestionnaire()).status).toBe('in_progress');
    });

    test('«Хочу» на экране желания (после отмены прежнего желания) — то же «Приглашение», одно сообщение', async () => {
      await world.cleanup();
      world = await UiChatWorld.create('wish-questionnaire-chat-wish', WISHED);
      guest = world.person(GUEST_TG);
      await openCard(guest, POOL_CARD);
      await guest.press(MY_WISH);
      await guest.press(CANCEL_WISH);
      await guest.press('Да');
      await waitUntil(() => guest.labels().includes(WANT));
      expect(guest.place().text).toContain('Курс «');
      const before = guest.lines().length;

      await guest.press(WANT);
      await waitUntil(() => guest.labels().includes(BEGIN));
      await Bun.sleep(QUIET_MS);

      await expectInvitation(guest);
      expect(guest.lines()).toHaveLength(before);
      expect(said(guest, 'Для вас подготовлена анкета')).toBe(false);
      expect(await wishStatuses(GUEST_TG, POOL_COURSE_ID)).toContain('pending');
    });

    test('«Хочу» на курсе без анкеты — желание expressed, экран желания, анкеты нет', async () => {
      await openCard(guest, INSTANT_CARD);

      await guest.press(WANT);
      await Bun.sleep(QUIET_MS);

      expect(guest.place().text).toContain('зафиксировано');
      expect(guest.labels()).toContain('🗑️ Отменить желание');
      expect(await wishStatuses(GUEST_TG, INSTANT_COURSE_ID)).toEqual([
        'expressed',
      ]);
      expect(await questionnaires(GUEST_TG, INSTANT_COURSE_ID)).toEqual([]);
      expect(said(guest, 'Анкета')).toBe(false);
    });
  });

  // ── «Я передумал» ──

  describe('«Я передумал»', () => {
    test('закрывает анкету и желание, возвращает на карточку; «Хочу» снова доступно и даёт новое «Приглашение»', async () => {
      await wantFromCard();
      const first = await onlyQuestionnaire();

      await guest.press(RECONSIDER);
      expect(guest.labels()).toEqual(['Да', 'Нет']);
      await guest.press('Да');

      expect(said(guest, '🙅 Анкета закрыта')).toBe(true);
      expect(guest.place().text).toContain(POOL_CARD);
      await waitWish('abandoned');
      expect((await onlyQuestionnaire()).status).toBe('abandoned');
      expect(await onlyQuestionnaire()).toMatchObject({
        uuid: first.uuid,
        abandonReason: 'by_user',
      });

      await waitUntil(() => guest.labels().includes(WANT));
      await guest.press(WANT);

      await expectInvitation(guest);
      const all = await questionnaires();
      expect(all).toHaveLength(2);
      expect(all.filter((one) => one.status === 'in_progress')).toHaveLength(1);
      expect(all.find((one) => one.status === 'in_progress')?.uuid).not.toBe(
        first.uuid,
      );
    });
  });

  // ── Вопросы и завершение ──

  describe('заполнение', () => {
    test('три вида вопроса и завершение: итог, желание confirmed, «К курсу» — карточка с «Моё желание»', async () => {
      await wantFromCard();

      await guest.press(BEGIN);
      await guest.press(MIDDLE);
      await guest.say('Хочу стать разработчиком');
      await guest.press(EVENING);
      await guest.press(WEEKEND);
      await guest.press(NEXT);

      expect(guest.place().text).toContain('✅ Анкета завершена');
      expect(guest.labels()).toContain(TO_COURSE);
      await waitWish('confirmed');
      const done = await onlyQuestionnaire();
      expect(done.status).toBe('completed');
      expect(done.answers.map((answer) => answer.questionCode)).toEqual([
        'experience_level',
        'goal_text',
        'study_format',
      ]);
      expect(done.answers[0]?.answerCode).toBe('middle');
      expect(done.answers[2]?.answerCode).toBe('evening,weekend');

      await guest.press(TO_COURSE);

      expect(said(guest, 'Желание пройти курс закреплено.')).toBe(true);
      expect(guest.place().text).toContain(POOL_CARD);
      await waitUntil(() => guest.labels().includes(MY_WISH));
      expect(guest.labels()).toContain(MY_WISH);
      expect(guest.labels()).not.toContain(WANT);
    });
  });

  // ── Продолжение ──

  describe('продолжение', () => {
    test('из pending: «Хочу» → «/back» → карточка → «Моё желание» → «Продолжить анкету» — текущий вопрос, принятые ответы на месте', async () => {
      await wantFromCard();
      await guest.press(BEGIN);
      await guest.press(NOVICE);
      expect(guest.place().text).toContain('Вопрос 2 из 3');

      await guest.say(BACK);
      await waitUntil(() => guest.labels().includes(MY_WISH));
      expect(guest.place().text).toContain(POOL_CARD);
      await guest.press(MY_WISH);
      expect(guest.place().text).toContain('ждёт ответов');
      expect(guest.labels()).toContain(RESUME);
      await guest.press(RESUME);

      expect(guest.place().text).toContain('Вопрос 2 из 3');
      expect(guest.place().text).not.toContain('📋 Анкета');
      const kept = await onlyQuestionnaire();
      expect(kept.status).toBe('in_progress');
      expect(kept.answers.map((answer) => answer.answerCode)).toEqual([
        'novice',
      ]);
    });

    test('завершённая анкета — «Продолжить анкету» на экране желания нет', async () => {
      await wantFromCard();
      await answerAll();
      await waitWish('confirmed');
      await guest.press(TO_COURSE);
      await waitUntil(() => guest.labels().includes(MY_WISH));

      await guest.press(MY_WISH);

      expect(guest.place().text).toContain('подтверждено');
      expect(guest.labels()).not.toContain(RESUME);
    });

    test('прерванная анкета — «Продолжить анкету» не предлагается, карточка снова с «Хочу»', async () => {
      await wantFromCard();
      await guest.press(BEGIN);
      await guest.press(ABANDON);
      await guest.press('Да');

      await waitWish('abandoned');
      await waitUntil(() => guest.labels().includes(WANT));

      expect(guest.labels()).toContain(WANT);
      expect(guest.labels()).not.toContain(MY_WISH);
      expect(guest.labels()).not.toContain(RESUME);
      expect((await onlyQuestionnaire()).status).toBe('abandoned');
    });
  });

  // ── /start посреди анкеты ──

  describe('/start посреди анкеты', () => {
    test('меню; возврат через «Курсы» и «Моё желание» — на текущем вопросе, неотправленные отметки пропали, принятые ответы целы', async () => {
      await wantFromCard();
      await guest.press(BEGIN);
      await guest.press(MIDDLE);
      await guest.say('Хочу стать разработчиком');
      await guest.press(EVENING);
      expect(guest.labels()).toContain(`${EVENING}✓`);

      await guest.say('/start');
      expect(guest.labels()).toContain('📖 Курсы');
      await openCard(guest, POOL_CARD);
      await waitUntil(() => guest.labels().includes(MY_WISH));
      await guest.press(MY_WISH);
      await guest.press(RESUME);

      expect(guest.place().text).toContain('Вопрос 3 из 3');
      expect(guest.labels()).toContain(EVENING);
      expect(guest.labels()).not.toContain(`${EVENING}✓`);
      const kept = await onlyQuestionnaire();
      expect(kept.status).toBe('in_progress');
      expect(kept.answers.map((answer) => answer.questionCode)).toEqual([
        'experience_level',
        'goal_text',
      ]);
    });
  });

  // ── Выбор в беседе: малый пул ──

  describe('выбор в беседе (малый пул)', () => {
    test('одиночный правится на месте: список, цифры одним рядом, нажатие меняет то же сообщение, «Пред.» есть, «Назад» нет', async () => {
      await beginPool();
      const first = guest.place();

      expect(first.text).toContain('Вопрос 1 из 3');
      expect(first.text).toContain('1. ( ) Новичок');
      expect(first.text).toContain('2. ( ) Средний');
      expect(rows(guest)[0]).toEqual(['1', '2', '3']);
      expect(guest.labels()).not.toContain(PREV);
      const before = guest.lines().length;

      await guest.press(MIDDLE);

      expect(guest.lines()).toHaveLength(before);
      expect(guest.place().message_id).toBe(first.message_id);
      expect(guest.place().text).toContain('Вопрос 2 из 3');
      expect(guest.labels()).toContain(PREV);
      expect(guest.labels().some((label) => label.includes('Назад'))).toBe(
        false,
      );
    });

    test('текст — новым сообщением: следующий вопрос приходит новым, у прежнего кнопок нет', async () => {
      await beginPool();
      await guest.press(NOVICE);
      const textQuestion = guest.place();
      const before = guest.lines().length;

      await guest.say('Хочу стать разработчиком');

      expect(guest.place().message_id).not.toBe(textQuestion.message_id);
      expect(guest.place().text).toContain('Вопрос 3 из 3');
      expect(guest.lines().length).toBeGreaterThan(before);
      expect(hasButtons(guest, textQuestion.message_id)).toBe(false);
    });

    test('множественный: «След.» только при отметках, отметка — [x] и «1✓», снятие прячет «След.» снова', async () => {
      await beginPool();
      await guest.press(NOVICE);
      await guest.say('Хочу стать разработчиком');
      expect(guest.place().text).toContain('1. [ ] Вечером');
      expect(guest.labels()).not.toContain(NEXT);

      await guest.press(EVENING);

      expect(guest.place().text).toContain('1. [x] Вечером');
      expect(guest.labels()).toContain(`${EVENING}✓`);
      expect(guest.labels()).toContain(NEXT);

      await guest.press(`${EVENING}✓`);

      expect(guest.place().text).toContain('1. [ ] Вечером');
      expect(guest.labels()).not.toContain(NEXT);
    });

    test('«Пред.» и «оставить»: прежние ответы видны, «След.» без правки их не меняет, дублей нет', async () => {
      await beginPool();
      await guest.press(NOVICE);
      await guest.say('Хочу стать разработчиком');
      const placed = await onlyQuestionnaire();
      const place = guest.place();

      await guest.press(PREV);
      expect(guest.place().message_id).toBe(place.message_id);
      expect(guest.place().text).toContain('Вопрос 2 из 3');
      expect(guest.place().text).toContain(
        'Твой прежний ответ: «Хочу стать разработчиком»',
      );

      await guest.press(PREV);
      expect(guest.place().text).toContain('Вопрос 1 из 3');
      expect(guest.place().text).toContain('1. (•) Новичок');
      expect(guest.labels()).toContain(`${NOVICE}•`);
      expect(guest.labels()).not.toContain(PREV);

      await guest.press(NEXT);
      expect(guest.place().text).toContain('Вопрос 2 из 3');
      expect(guest.place().text).toContain('Хочу стать разработчиком');

      await guest.press(NEXT);
      expect(guest.place().text).toContain('Вопрос 3 из 3');

      const kept = await onlyQuestionnaire();
      expect(kept.status).toBe('in_progress');
      expect(kept.answers).toEqual(placed.answers);
      expect(new Set(codesOf(kept)).size).toBe(codesOf(kept).length);
    });

    test('переответ: назад к первому, «2» — запись одна, следующим идёт вопрос с прежним ответом, завершение даёт итог и confirmed', async () => {
      await beginPool();
      await guest.press(NOVICE);
      await guest.say('Хочу стать разработчиком');
      await guest.press(PREV);
      await guest.press(PREV);
      expect(guest.place().text).toContain('1. (•) Новичок');

      await guest.press(MIDDLE);

      const changed = await onlyQuestionnaire();
      expect(codesOf(changed)).toEqual(['experience_level', 'goal_text']);
      expect(changed.answers[0]?.answerCode).toBe('middle');
      expect(guest.place().text).toContain('Вопрос 2 из 3');
      expect(guest.place().text).toContain(
        'Твой прежний ответ: «Хочу стать разработчиком»',
      );

      await guest.press(NEXT);
      await guest.press(EVENING);
      await guest.press(NEXT);

      expect(guest.place().text).toContain('✅ Анкета завершена');
      await waitWish('confirmed');
      const done = await onlyQuestionnaire();
      expect(done.status).toBe('completed');
      expect(codesOf(done)).toEqual([
        'experience_level',
        'goal_text',
        'study_format',
      ]);
      expect(done.answers.map((answer) => answer.answerCode)).toEqual([
        'middle',
        expect.any(String),
        'evening',
      ]);
    });

    test('старая кнопка: повторное нажатие по данным ответа на первый вопрос — «Экран обновился.» и текущий вопрос на месте, ответ не меняется', async () => {
      await beginPool();
      const { line, data } = buttonOf(guest, NOVICE);
      await guest.press(NOVICE);
      const answered = await onlyQuestionnaire();
      const before = guest.lines().length;

      await world.receivePress(GUEST_TG, data, line.message_id);

      expect(guest.lines()).toHaveLength(before);
      expect(guest.place().message_id).toBe(line.message_id);
      expect(guest.place().text).toContain(STALE_SCREEN);
      expect(guest.place().text).toContain('Вопрос 2 из 3');
      expect((await onlyQuestionnaire()).answers).toEqual(answered.answers);
    });
  });

  // ── Настоящий пул «UX/UI Дизайн с нуля» ──

  describe('пул «UX/UI» (беседа)', () => {
    const beginUx = async (): Promise<void> => {
      await wantFromCard(guest, UX_CARD);
      await guest.press(BEGIN);
    };

    test('«Другое» с уточнением (множественный): шаг уточнения на том же сообщении, текст — следующий вопрос новым, ответ и возврат с «Другое: «…»»', async () => {
      await beginUx();
      const first = guest.place();
      expect(first.text).toContain('Вопрос 1 из 8');

      await guest.press(OTHER);
      expect(guest.place().text).toContain('6. [x] Другое');
      await guest.press(NEXT);

      expect(guest.place().message_id).toBe(first.message_id);
      expect(guest.place().text).toContain('Ты выбрал «Другое». Уточни');
      expect(guest.labels()).toContain(SKIP);
      expect(guest.labels()).not.toContain(PREV);

      await guest.say('Из ютуба');

      expect(guest.place().message_id).not.toBe(first.message_id);
      expect(guest.place().text).toContain('Вопрос 2 из 8');
      expect(hasButtons(guest, first.message_id)).toBe(false);
      const saved = (await onlyQuestionnaire(UX_COURSE_ID)).answers.find(
        (answer) => answer.questionCode === 'how_found',
      );
      expect(saved).toMatchObject({
        answerCode: 'other',
        answerText: 'Из ютуба',
      });

      await guest.press(PREV);
      expect(guest.place().text).toContain('[x] Другое: «Из ютуба»');
      expect(guest.labels()).toContain(`${OTHER}✓`);
    });

    test('«Пропустить» уточнение: следующий вопрос в том же сообщении, текста уточнения нет', async () => {
      await beginUx();
      await answerFirst(guest);
      const second = guest.place();
      expect(second.text).toContain('Вопрос 2 из 8');
      await guest.press(OTHER);
      await guest.press(NEXT);
      expect(guest.place().text).toContain('Ты выбрал «Другое». Уточни');

      await guest.press(SKIP);

      expect(guest.place().message_id).toBe(second.message_id);
      expect(guest.place().text).toContain('Вопрос 3 из 8');
      const saved = (await onlyQuestionnaire(UX_COURSE_ID)).answers.find(
        (answer) => answer.questionCode === 'interest_reason',
      );
      expect(saved).toBeDefined();
      expect(saved?.answerText).toBeUndefined();
    });

    test('хвост по ответу: base → base_days, base_time; назад и intensive → intensive_time; base-ответы сняты, анкета completed, желание confirmed', async () => {
      await beginUx();
      await answerUxTo(guest, UX_INTENSITY_INDEX - 1);
      expect(guest.place().text).toContain(`Вопрос ${UX_INTENSITY_INDEX} из 8`);

      await guest.press('1');
      expect(guest.place().text).toContain('Вопрос 8 из 10');
      await answerFirst(guest);
      expect(guest.place().text).toContain('Вопрос 9 из 10');
      await answerFirst(guest);
      expect(guest.place().text).toContain('Вопрос 10 из 10');

      await guest.press(PREV);
      await guest.press(PREV);
      await guest.press(PREV);
      expect(guest.place().text).toContain(
        `Вопрос ${UX_INTENSITY_INDEX} из 10`,
      );
      expect(guest.place().text).toContain('1. (•)');

      await guest.press('2');
      expect(guest.place().text).toContain('Вопрос 8 из 9');
      expect(guest.place().text).toContain('Любое время');

      await answerUxToEnd(guest);

      await waitWish('confirmed', UX_COURSE_ID);
      const done = await onlyQuestionnaire(UX_COURSE_ID);
      expect(done.status).toBe('completed');
      const codes = codesOf(done);
      expect(codes).not.toContain('base_days');
      expect(codes).not.toContain('base_time');
      expect(codes).toContain('intensive_time');
      expect(new Set(codes).size).toBe(codes.length);
      expect(
        done.answers.find((answer) => answer.questionCode === 'intensity')
          ?.answerCode,
      ).toBe('intensive');
    });

    test('нет обрезки: полный проход пула с подписями до 184 знаков не пишет предупреждение мессенджера', async () => {
      await beginUx();

      await answerUxToEnd(guest);

      expect(guest.place().text).toContain('✅ Анкета завершена');
      expect(JSON.stringify(world.logger.records)).not.toContain(TRIM_WARNING);
    });
  });
});
