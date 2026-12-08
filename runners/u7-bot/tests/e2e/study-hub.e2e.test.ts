import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { type BotPerson, BotWorld } from '../helpers/bot-world';
import { dropStudent } from '../helpers/student-fate';
import { waitUntil } from '../helpers/wait-until';

// Хаб «🎓 Моя учёба» на беседе (мир `core-education`, люди и записи — его
// `students`): кнопка меню есть у каждого, у кого есть запись любого статуса
// (учится, окончил, ушёл), и ровно одна. Хаб открывает свою запись сразу (живая, одна) или список, показывает
// состояние записи и ведёт: «Начать занятие» — открывает занятие и текущий шаг в одно нажатие,
// «📋 Поток» (у записи с итогом) — на карточку потока, где «🤔 Что дальше?» доступна окончившему
// и скрыта у ушедшего; учащемуся «📋 Поток» нет. Тексты и права экранов проверены в
// `frontend/learning`; здесь — сквозные сценарии.

const GUEST_TG = 1001; // «Гость» — записей нет
const ANDREY_TG = 1003; // «Андрей» — учится в потоке 2, ушёл из потока 3
const MARINA_TG = 1007; // «Марина» — прошла модуль потока 2 (advanced), единственная запись
const DMITRY_TG = 100000011; // «Дмитрий» — прошёл модуль завершённого потока 3 (advanced)

/** «JS Core — Поток 2»: идёт обучение; живая запись Андрея, исход Марины. */
const ACTIVE_STREAM = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
const ACTIVE_TITLE = 'JS Core — Поток 2';
/** Запись Андрея в потоке 2. */
const ANDREY_ACTIVE_RECORD = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0';
/** «JS Core — Поток 3»: завершён; брошенная запись Андрея и исход Дмитрия. */
const DONE_TITLE = 'JS Core — Поток 3';

const STUDY = '🎓 Моя учёба';
const START = '▶️ Начать занятие';
const CONTINUE = '▶️ Продолжить занятие';
const PROGRAM = '📖 Программа модуля';
const MY_STREAM = '📋 Поток';
const ALL = '🗂 Мои потоки';
const MAIN_MENU = '↩️ Главное меню';
const WHAT_NEXT = '🤔 Что дальше?';
const DONE_STEP = '✅ Выполнено';
const END_SESSION = '⏹ Завершить занятие';
const NOT_ENROLLED = 'Вы не записаны ни на один поток';
const PROGRESS = '📊 Мой прогресс';
const BACK_TO_STUDY = '⬅️ К учёбе';

/** Подписи кнопок последнего сообщения человека. */
const labelsOfLast = (person: BotPerson) =>
  person
    .last()
    .keyboard.flat()
    .map((button) => button.text);

describe('E2E: хаб «Моя учёба» (беседа)', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('study-hub-e2e');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** `/start` → кнопка меню «🎓 Моя учёба» → экран хаба. */
  const openHub = async (person: BotPerson) => {
    await person.say('/start');
    await person.press(STUDY);
  };

  test('окончивший (Марина, advanced, поток идёт): в меню одна кнопка; хаб сразу в состоянии «пройден» без «Продолжить»; «📋 Поток» — карточка с доступной «🤔 Что дальше?»', async () => {
    const marina = world.person(MARINA_TG);
    await marina.say('/start');
    expect(
      labelsOfLast(marina).filter((label) => label === STUDY),
    ).toHaveLength(1);

    await marina.press(STUDY);

    expect(marina.last().text).toContain('Моя учёба');
    expect(marina.last().text).toContain(ACTIVE_TITLE);
    expect(marina.last().text).toContain('Модуль пройден.');
    expect(marina.last().text).not.toContain('Поток завершён');
    expect(labelsOfLast(marina)).toEqual(
      expect.arrayContaining([PROGRAM, MY_STREAM, MAIN_MENU]),
    );
    expect(labelsOfLast(marina)).not.toContain(START);
    expect(labelsOfLast(marina)).not.toContain(CONTINUE);
    expect(labelsOfLast(marina)).not.toContain(ALL);

    await marina.press(MY_STREAM);

    expect(marina.last().text).toContain(ACTIVE_TITLE);
    expect(labelsOfLast(marina)).toContain(WHAT_NEXT);
    expect(labelsOfLast(marina)).not.toContain(`🚫 ${WHAT_NEXT}`);
  });

  test('ушедший (Андрей, обе записи закрыты): кнопка в меню есть; хаб — список двух потоков, свежий сверху; строка открывает состояние «ушёл»; на карточке «🤔 Что дальше?» нет', async () => {
    await dropStudent(world.app, {
      studentTelegramId: ANDREY_TG,
      streamId: ACTIVE_STREAM,
      studentId: ANDREY_ACTIVE_RECORD,
    });
    const andrey = world.person(ANDREY_TG);
    // Уход открывает окно «ушёл» (Ф4, О-1): приглашение асинхронно — ждём его,
    // чтобы ответ на /start был последним сообщением.
    await waitUntil(() =>
      andrey
        .lines()
        .some((line) =>
          line.text.includes(`Отзывы по потоку «${ACTIVE_TITLE}»`),
        ),
    );
    await andrey.say('/start');
    expect(labelsOfLast(andrey)).toContain(STUDY);

    await andrey.press(STUDY);

    expect(andrey.last().text).toContain('Выбери поток, чтобы открыть:');
    // Над списком — дверь в открытое окно «ушёл».
    expect(labelsOfLast(andrey)[0]).toBe('✍️ Написать отзывы');
    expect(
      labelsOfLast(andrey)
        .filter((label) => label.startsWith('🚪'))
        .slice(0, 2),
    ).toEqual([`🚪 ${ACTIVE_TITLE} · Ушёл`, `🚪 ${DONE_TITLE} · Ушёл`]);

    await andrey.press(`🚪 ${ACTIVE_TITLE} · Ушёл`);

    expect(andrey.last().text).toContain(ACTIVE_TITLE);
    expect(andrey.last().text).toContain('Ты ушёл из этого потока.');
    expect(labelsOfLast(andrey)).toEqual(
      expect.arrayContaining([PROGRAM, MY_STREAM, ALL]),
    );
    expect(labelsOfLast(andrey)).not.toContain(START);
    expect(labelsOfLast(andrey)).not.toContain(CONTINUE);

    await andrey.press(MY_STREAM);

    // Ушедшему выбирать нечего: кнопки нет совсем — недоступное скрыто.
    expect(labelsOfLast(andrey)).not.toContain(`🚫 ${WHAT_NEXT}`);
    expect(labelsOfLast(andrey)).not.toContain(WHAT_NEXT);
  });

  test('поток завершён (Дмитрий, advanced в завершённом потоке): хаб сразу, состояние «пройден» и «🏁 Поток завершён»', async () => {
    const dmitry = world.person(DMITRY_TG);

    await openHub(dmitry);

    expect(dmitry.last().text).toContain(DONE_TITLE);
    expect(dmitry.last().text).toContain('Модуль пройден.');
    expect(dmitry.last().text).toContain('🏁 Поток завершён.');
  });

  test('человек без записей (Гость): кнопки «🎓 Моя учёба» в меню нет', async () => {
    const guest = world.person(GUEST_TG);

    await guest.say('/start');

    expect(labelsOfLast(guest)).not.toContain(STUDY);
    expect(guest.last().keyboard.length).toBeGreaterThan(0);
  });

  test('живая запись (Андрей): в меню ровно одна «Моя учёба»; хаб сразу на живой записи, «🗂 Мои потоки» есть, «📋 Поток» нет, «Начать занятие» — занятие и карточка текущего шага в одно нажатие', async () => {
    const andrey = world.person(ANDREY_TG);
    await andrey.say('/start');
    expect(
      labelsOfLast(andrey).filter((label) => label === STUDY),
    ).toHaveLength(1);

    await andrey.press(STUDY);

    expect(andrey.last().text).toContain(ACTIVE_TITLE);
    expect(labelsOfLast(andrey)).toEqual(
      expect.arrayContaining([START, PROGRAM, ALL, MAIN_MENU]),
    );
    // Учащемуся карточка потока — через «Мой прогресс», не с хаба.
    expect(labelsOfLast(andrey)).not.toContain(MY_STREAM);
    expect(labelsOfLast(andrey)).not.toContain(CONTINUE);

    await andrey.press(START);

    expect(andrey.last().text).toContain('знакомство с переменными');
    expect(labelsOfLast(andrey)).toContain(DONE_STEP);
    expect(labelsOfLast(andrey)).toContain(END_SESSION);
  });

  test('«📊 Мой прогресс» (Андрей): общий экран прогресса его записи — «⬅️ К учёбе» возвращает в хаб', async () => {
    const andrey = world.person(ANDREY_TG);
    await openHub(andrey);

    await andrey.press(PROGRESS);

    expect(andrey.last().text).toContain('📊 Мой прогресс — ');
    expect(andrey.last().text).toContain(ACTIVE_TITLE);
    expect(andrey.last().text).toContain('Прогресс по модулю');
    expect(labelsOfLast(andrey)).toEqual(
      expect.arrayContaining([BACK_TO_STUDY, MY_STREAM, MAIN_MENU]),
    );
    expect(labelsOfLast(andrey)).not.toContain('🎯 Итог');
    expect(labelsOfLast(andrey)).toContain('📜 История шагов');

    await andrey.press(BACK_TO_STUDY);

    expect(andrey.last().text).toContain('Моя учёба');
    expect(andrey.last().text).toContain(ACTIVE_TITLE);
    expect(labelsOfLast(andrey)).toContain(PROGRESS);
  });

  test('«📊 Мой прогресс» (Марина, итог «пройден»): прогресс закрытой записи виден', async () => {
    const marina = world.person(MARINA_TG);
    await openHub(marina);

    await marina.press(PROGRESS);

    expect(marina.last().text).toContain('Прогресс по модулю');
  });

  test('занятие идёт (Андрей): хаб показывает «Продолжить занятие» вместо «Начать»', async () => {
    const andrey = world.person(ANDREY_TG);
    await openHub(andrey);
    await andrey.press(START);

    await andrey.say('/study');

    expect(labelsOfLast(andrey)).toContain(CONTINUE);
    expect(labelsOfLast(andrey)).not.toContain(START);
  });

  test('`/study` студента (Андрей) открывает хаб его живой записи', async () => {
    const andrey = world.person(ANDREY_TG);

    await andrey.say('/study');

    expect(andrey.last().text).toContain(ACTIVE_TITLE);
    expect(labelsOfLast(andrey)).toEqual(
      expect.arrayContaining([START, PROGRAM, ALL, MAIN_MENU]),
    );
    // Учащемуся карточка потока — через «Мой прогресс», не с хаба.
    expect(labelsOfLast(andrey)).not.toContain(MY_STREAM);
  });

  test('`/study` гостя: понятный ответ «не записан», как у кнопки', async () => {
    const guest = world.person(GUEST_TG);

    await guest.say('/study');

    expect(guest.last().text).toContain(NOT_ENROLLED);
  });

  test('«↩️ Главное меню» из хаба — меню беседы, кнопка «Моя учёба» в нём на месте', async () => {
    const marina = world.person(MARINA_TG);
    await openHub(marina);

    await marina.press(MAIN_MENU);

    expect(marina.last().text).toContain(
      'Здесь — школа, курсы и учёба. Выбери раздел.',
    );
    expect(labelsOfLast(marina)).toContain(STUDY);
    expect(labelsOfLast(marina)).toContain('🏫 Школа');
  });

  test('`/link` на хабе (Андрей): ссылка в 22 знака; у Марины по ней открывается её хаб, а не хаб Андрея', async () => {
    const andrey = world.person(ANDREY_TG);
    await openHub(andrey);

    await andrey.say('/link');
    const raw = andrey.last().text.split('start=')[1] ?? '';
    const code = raw.replaceAll('\\', '').split(/\s/)[0] ?? '';
    expect(code).toHaveLength(22);
    const marina = world.person(MARINA_TG);
    await marina.say(`/start ${code}`);

    expect(marina.last().text).toContain('Модуль пройден.');
    expect(marina.last().text).not.toContain('Учёба: ▶️ Учишься');
  });
});
