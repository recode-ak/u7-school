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

  const onlyQuestionnaire = async (): Promise<QuestionnaireView> => {
    const list = await questionnaires();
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
  const wantFromCard = async (person: UiChatPerson = guest): Promise<void> => {
    await openCard(person, POOL_CARD);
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
});
