import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  EditStreamUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import { type BridgePerson, BridgeWorld } from '../helpers/bridge-world';

// Мастер «Новый поток» и правка потока на карточке, сквозь мост: «🛠️ Менторинг → ➕ Создать
// поток» → выбор модуля → форма из четырёх шагов → карточка. Экраны, поля и
// вызовы UC проверены в `frontend/streams`; здесь — путь человека через два
// механизма: отказ на поле даты, отказ UC администратору вне списка школы,
// кнопка старого сообщения, «Ничего не изменилось» и конфликт версии формы.
// Даты — только далёкого будущего (2099) и заведомо прошлого (2000): часы
// мира настоящие; время вводится по зоне школы (UTC+5). Номер потока: первый
// шаг предлагает «<модуль> - <номер школы>»; основание тестовой школы 9,
// поэтому первый поток — 10.

const MENTOR_TG = 1004; // «Алексей» — ментор школы по списку мира
const ADMIN_TG = 1005; // «Администратор» — ADMIN вне списка школы

const MODULE_TITLE = 'JavaScript Основы';
const MENTORING = '🛠️ Менторинг';
const CREATE_BUTTON = '➕ Создать поток';
const CREATE_ACTION = '📝 Создать поток';
const OTHER_MODULE = '⬅️ Другой модуль';
const MY_STREAMS = '📋 Мои потоки';
const SEND = '✅ Отправить';
const NEXT = 'След. ▶️';
const PICK_TEXT = 'Выбери модуль курса — поток пойдёт по нему.';
const STREAM_TITLE = 'E2E Поток';
const FORM_NOTE =
  'Описание, цель, результат, правила, аудитория и «Дополнительно» возьмутся из модуля. Спрошу название, дату и время старта, место и кодовое слово.';
const PAST_REFUSAL =
  'Время старта уже прошло — укажи дату и время позже текущих';
const ADMIN_REFUSAL = 'Создать поток может ментор школы';
const UNCHANGED = 'Ничего не изменилось';
const CONFLICT =
  'Данные изменились — свежие значения подставлены, введённое осталось';

/** «JS Core — Поток 1»: набор, ментор — Алексей. */
const PLAIN_ROW = '🟡 JS Core — Поток 1';
const PLAIN_STREAM = 'e0e0e0e0-e0e0-e0e0-e0e0-e0e0e0e0e0e0';

/** Подписи кнопок последнего сообщения человека. */
const labelsOfLast = (person: BridgePerson) =>
  person
    .last()
    .keyboard.flat()
    .map((button) => button.text);

/** Мастер до формы: «🛠️ Менторинг» → «➕ Создать поток» → модуль мира. */
async function toForm(person: BridgePerson): Promise<void> {
  await person.say('/start');
  await person.press(MENTORING);
  await person.press(CREATE_BUTTON);
  await person.press(MODULE_TITLE);
}

/** Шаг названия предлагает «<модуль> - <номер>»: «Сейчас: …» стоит в строке целиком. */
const offered = (number: number) => `Сейчас: ${MODULE_TITLE} - ${number}\n`;

/** Форма: название, старт; место и слово пропущены — до итога. */
async function fill(
  person: BridgePerson,
  start: string,
  title = STREAM_TITLE,
): Promise<void> {
  await person.press(CREATE_ACTION);
  await person.say(title);
  await person.say(start);
  await person.press(NEXT);
  await person.press(NEXT);
}

describe('E2E: мастер «Новый поток»', () => {
  let world: BridgeWorld;
  let mentor: BridgePerson;

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-create-e2e');
    mentor = world.person(MENTOR_TG);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('«🛠️ Менторинг» → «➕ Создать поток» → список опубликованных модулей с обновлением и выходом', async () => {
    await mentor.say('/start');
    await mentor.press(MENTORING);
    await mentor.press(CREATE_BUTTON);

    expect(mentor.last().text).toContain(PICK_TEXT);
    expect(labelsOfLast(mentor)).toEqual(
      expect.arrayContaining([MODULE_TITLE, '🔄 Обновить список', MY_STREAMS]),
    );
  });

  test('модуль → форма → название, старт, места и слова нет → итог → «✅ Отправить» → карточка со временем старта по зоне школы', async () => {
    await toForm(mentor);

    expect(mentor.last().text).toContain(
      `📝 Новый поток по модулю «${MODULE_TITLE}»`,
    );
    expect(mentor.last().text).toContain(FORM_NOTE);
    expect(labelsOfLast(mentor)).toEqual(
      expect.arrayContaining([CREATE_ACTION, OTHER_MODULE, MY_STREAMS]),
    );

    await fill(mentor, '01.01.2099 19:00');
    expect(mentor.last().text).toContain('Итог');
    await mentor.press(SEND);

    expect(mentor.last().text).toContain(`📋 «${STREAM_TITLE}»`);
    expect(mentor.last().text).toContain(
      '📅 Старт: 01.01.2099 в 19:00 (UTC+5)',
    );
    expect(mentor.last().text).not.toContain('📍');
    expect(mentor.last().text).toContain(`📚 Модуль: «${MODULE_TITLE}»`);
    expect(labelsOfLast(mentor)).toEqual(
      expect.arrayContaining(['✏️ Изменить', MY_STREAMS]),
    );
  });

  test('номер потока: мастер предлагает «модуль - 10» и поток получает его; своё название тоже тратит номер — третий мастер предлагает 12', async () => {
    await toForm(mentor);
    await mentor.press(CREATE_ACTION);
    expect(mentor.last().text).toContain(offered(10));
    await mentor.press(NEXT);
    await mentor.say('01.01.2099 19:00');
    await mentor.press(NEXT);
    await mentor.press(NEXT);
    await mentor.press(SEND);
    expect(mentor.last().text).toContain(`📋 «${MODULE_TITLE} - 10»`);

    await toForm(mentor);
    await mentor.press(CREATE_ACTION);
    expect(mentor.last().text).toContain(offered(11));
    await mentor.say(STREAM_TITLE);
    await mentor.say('01.01.2099 19:00');
    await mentor.press(NEXT);
    await mentor.press(NEXT);
    await mentor.press(SEND);
    expect(mentor.last().text).toContain(`📋 «${STREAM_TITLE}»`);

    await toForm(mentor);
    await mentor.press(CREATE_ACTION);
    expect(mentor.last().text).toContain(offered(12));
  });

  test('место и слово при создании видны ментору на карточке', async () => {
    await toForm(mentor);
    await mentor.press(CREATE_ACTION);
    await mentor.say(STREAM_TITLE);
    await mentor.say('01.01.2099 19:00');
    await mentor.say('ул. Щукина, 5');
    await mentor.say('зимний-набор');
    await mentor.press(SEND);

    expect(mentor.last().text).toContain('📍 Место: ул. Щукина, 5');
    expect(mentor.last().text).toContain('🔑 Кодовое слово: «зимний-набор»');
  });

  test('прошедшая дата — отказ на поле «Дата и время старта»: шаг тот же, замечание первой строкой, введённое цело, потока нет', async () => {
    await toForm(mentor);
    await fill(mentor, '01.01.2000 19:00');

    await mentor.press(SEND);

    expect(mentor.last().text).toContain(PAST_REFUSAL);
    expect(mentor.last().text).toContain('Шаг 2/4: Дата и время старта');
    expect(mentor.last().text).toContain(
      'Формат: ДД.ММ.ГГГГ ЧЧ:ММ по времени UTC+5',
    );
    expect(mentor.last().text).not.toContain('📋 «');
  });

  test('«⬅️ Другой модуль» — назад на выбор модуля', async () => {
    await toForm(mentor);

    await mentor.press(OTHER_MODULE);

    expect(mentor.last().text).toContain(PICK_TEXT);
  });

  test('«📋 Мои потоки» с формы — экран «Мои потоки» беседы: потоки ментора и «➕ Создать поток», не список старого механизма', async () => {
    await toForm(mentor);

    await mentor.press(MY_STREAMS);

    expect(mentor.last().text).toContain('Мои потоки');
    expect(labelsOfLast(mentor)).toEqual(
      expect.arrayContaining([PLAIN_ROW, CREATE_BUTTON]),
    );
    expect(world.dialogOf(MENTOR_TG)?.path).not.toBe('mentor/my-streams');
  });

  test('кнопка «➕ Создать поток» из старого сообщения (mentor:create-stream:start) открывает мастер', async () => {
    const planted = await world.plantLegacyScreen(
      MENTOR_TG,
      { path: 'mentor/submenu', seq: 4 },
      { text: 'Кнопка из прошлого', code: 'mentor:create-stream:start' },
    );
    const restarted = await world.restart();
    const person = restarted.person(MENTOR_TG);

    await person.tap(planted.data, planted.line.message_id);

    expect(person.last().text).toContain(PICK_TEXT);
    world = restarted;
  });

  // Двери «➕ Создать поток» у админа нет (право создания — только у ментора
  // школы), но кнопка прежнего сообщения ведёт в мастер: защита — политика UC.
  test('админ вне списка школы по старой кнопке mentor:create-stream:start проходит мастер и получает отказ UC на отправке', async () => {
    const planted = await world.plantLegacyScreen(
      ADMIN_TG,
      { path: 'mentor/submenu', seq: 4 },
      { text: 'Кнопка из прошлого', code: 'mentor:create-stream:start' },
    );
    const restarted = await world.restart();
    const admin = restarted.person(ADMIN_TG);
    await admin.tap(planted.data, planted.line.message_id);
    await admin.press(MODULE_TITLE);
    await fill(admin, '01.01.2099 19:00');

    await admin.press(SEND);

    const shown = [admin.last().text, restarted.lastAnswer() ?? ''].join('\n');
    expect(shown).toContain(ADMIN_REFUSAL);
    expect(admin.last().text).not.toContain('📋 «');
    world = restarted;
  });
});

describe('E2E: правка потока — экран «✏️ Изменить поток»', () => {
  let world: BridgeWorld;
  let mentor: BridgePerson;

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-edit-e2e');
    mentor = world.person(MENTOR_TG);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Правка потока набора ментора: «🛠️ Менторинг» → строка потока → «✏️ Изменить». */
  const openEdit = async () => {
    await mentor.say('/start');
    await mentor.press(MENTORING);
    await mentor.press(PLAIN_ROW);
    await mentor.press('✏️ Изменить');
  };

  test('«✏️ Набор» нетронутая: итог без изменений — «Ничего не изменилось», экран прежний', async () => {
    await openEdit();
    await mentor.press('✏️ Набор');
    await mentor.press(NEXT);
    await mentor.press(NEXT);
    const before = mentor.last().text;

    await mentor.press(`🚫 ${SEND}`);

    const shown = [mentor.last().text, world.lastAnswer() ?? ''].join('\n');
    expect(shown).toContain(UNCHANGED);
    expect(mentor.last().text).toBe(before);
  });

  test('устаревшая форма: поток изменили, пока форма открыта — «Данные изменились…», введённое цело, повтор проходит', async () => {
    await openEdit();
    await mentor.press('✏️ Набор');
    await mentor.say('02.01.2099 19:00');
    await mentor.press(NEXT);
    const actor = await world.app.userByTelegramId(MENTOR_TG);
    expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        EditStreamUcDef.command({
          streamId: PLAIN_STREAM,
          description: 'Описание поправили в другом окне',
        }),
        actor,
        testTrace(),
      ),
    );

    await mentor.press(SEND);

    // Заметка — отдельное сообщение перед повторным вопросом шага.
    const shown = [
      mentor.lines().at(-2)?.text ?? '',
      mentor.last().text,
      world.lastAnswer() ?? '',
    ].join('\n');
    expect(shown).toContain(CONFLICT);

    await mentor.press(SEND);

    expect(mentor.last().text).toContain(
      '📅 Старт: 02.01.2099 в 19:00 (UTC+5)',
    );
  });
});
