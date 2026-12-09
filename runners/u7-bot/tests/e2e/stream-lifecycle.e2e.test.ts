import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  ActivateStreamUcDef,
  CompleteStreamUcDef,
  GetStreamUcDef,
  GetStudentProgressUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import { MentorStreamsScreenDef } from '@u7-scl/ui';
import { expectOk, testTrace } from 'dmg-core/testing';
import { type BotPerson, BotWorld } from '../helpers/bot-world';
import {
  CORE_EDUCATION_WORLD,
  type PersonDef,
  type StreamDef,
  type StudentDef,
  type WorldDefinition,
} from '../worlds';
import { deterministicUuid } from '../worlds/uuid';

/**
 * E2E жизненного цикла потока на карточке беседы (S02m): запуск набора,
 * завершение обучения, архив — кнопки карточки, отказы домена на устаревшей
 * карточке и карточка чужого потока без кнопок жизненного цикла. Экраны и тексты карточки проверены в
 * `frontend/streams`; здесь — путь «🛠️ Менторинг → строка потока» и сквозное действие над потоком.
 *
 * Мир — `core-education` плюс производные потоки: каждый статус потока и
 * каждая ветка отказа получают свой поток, чтобы мутирующие сценарии не
 * влияли друг на друга. Роли: `dev` — ментор-владелец, `mentor2` — чужой
 * ментор, `admin` — администратор.
 */

const COURSE_ID = 'cb000001-0000-4000-8000-000000000001';
const MODULE_ID = 'ab000001-0000-4000-8000-000000000001';
const PROJECT_ID = 'bb000001-0000-4000-8000-000000000001';
const LESSON_ID = 'cb000001-0000-4000-8000-000000000002';
const STEP1_ID = 'db000001-0000-4000-8000-000000000001';
const STEP2_ID = 'db000002-0000-4000-8000-000000000002';

const streamId = (key: string): string => deterministicUuid(`stream:${key}`);
const studentId = (key: string): string => deterministicUuid(`student:${key}`);

const TG = {
  mentor: 1004,
  admin: 1005,
  otherMentor: 1009,
  enrolled: 1201,
  busy: 1202,
};

const MENTORING = '🛠️ Менторинг';
const COMPLETED_FILTER = MentorStreamsScreenDef.actions.completed.label;
const NEXT_PAGE = MentorStreamsScreenDef.actions.next.label;
const LAUNCH = '🚀 Запустить';
const COMPLETE = '✅ Завершить';
const ARCHIVE = '📁 В архив';

function learner(key: string, name: string, telegramId: number): PersonDef {
  return { key, name, telegramId, roles: ['GUEST'], registeredAt: 'T-90d' };
}

/** Поток ментора `dev` в заданном статусе: набор → обучение → итог → архив. */
function devStream(
  key: string,
  title: string,
  status: 'enrollment' | 'active' | 'completed' | 'archived',
): StreamDef {
  return {
    key,
    uuid: streamId(key),
    title,
    description: `Поток «${title}» для e2e жизненного цикла.`,
    courseKey: 'course-lifecycle',
    moduleKey: 'mod-lifecycle',
    mentorKey: 'dev',
    status,
    startedAt: 'T-20d',
  };
}

const LIFECYCLE_WORLD: WorldDefinition = {
  ...CORE_EDUCATION_WORLD,
  name: 'stream-lifecycle',
  description:
    'core-education и потоки во всех статусах для e2e жизненного цикла',
  persons: [
    ...(CORE_EDUCATION_WORLD.persons ?? []),
    learner('learner-enrolled', 'Зачисленный', TG.enrolled),
    learner('learner-busy', 'Учащийся', TG.busy),
  ],
  courses: [
    ...(CORE_EDUCATION_WORLD.courses ?? []),
    {
      key: 'course-lifecycle',
      uuid: COURSE_ID,
      title: 'Курс «Жизненный цикл»',
      description: 'Курс для e2e сценариев потоков.',
      authorKey: 'dev',
      modules: [
        {
          key: 'mod-lifecycle',
          uuid: MODULE_ID,
          title: 'Модуль «Жизненный цикл»',
          description: 'Модуль с двумя шагами.',
          projects: [
            {
              key: 'proj-lifecycle',
              uuid: PROJECT_ID,
              title: 'Проект потока',
              lessons: [
                {
                  key: 'less-lifecycle',
                  uuid: LESSON_ID,
                  title: 'Урок потока',
                  steps: [
                    {
                      key: 'step-one',
                      uuid: STEP1_ID,
                      description: 'Первый шаг',
                      content: 'Тело первого шага.',
                    },
                    {
                      key: 'step-two',
                      uuid: STEP2_ID,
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
    },
  ],
  streams: [
    ...(CORE_EDUCATION_WORLD.streams ?? []),
    devStream('stream-launch', 'JS Core — набор', 'enrollment'),
    devStream('stream-not-ready', 'JS Core — черновик', 'enrollment'),
    devStream('stream-foreign', 'JS Core — чужой', 'enrollment'),
    devStream('stream-live', 'JS Core — идёт', 'active'),
    devStream('stream-complete', 'JS Core — к завершению', 'active'),
    devStream('stream-busy', 'JS Core — с учащимся', 'active'),
    devStream('stream-wrong', 'JS Core — устаревший экран', 'active'),
    devStream('stream-done', 'JS Core — завершён', 'completed'),
    devStream('stream-archive', 'JS Core — в архив', 'completed'),
    devStream('stream-archived', 'JS Core — архив', 'archived'),
  ],
  students: [
    ...(CORE_EDUCATION_WORLD.students ?? []),
    {
      key: 'stud-enrolled',
      personKey: 'learner-enrolled',
      streamKey: 'stream-launch',
      enrolledAt: 'T-5d',
      status: 'enrolled',
      steps: [],
    } satisfies StudentDef,
    {
      key: 'stud-busy',
      personKey: 'learner-busy',
      streamKey: 'stream-busy',
      enrolledAt: 'T-19d',
      status: 'active',
      currentStepKey: 'step-one',
      steps: [{ stepKey: 'step-one', status: 'issued', issuedAt: 'T-18d' }],
    } satisfies StudentDef,
  ],
};

/** Подписи кнопок последнего сообщения человека. */
const labelsOfLast = (person: BotPerson) =>
  person
    .last()
    .keyboard.flat()
    .map((button) => button.text);

describe('E2E: жизненный цикл потока — запуск, завершение, архив', () => {
  let world: BotWorld;
  let mentor: BotPerson;

  beforeEach(async () => {
    world = await BotWorld.create('stream-lifecycle-e2e', {
      world: LIFECYCLE_WORLD,
    });
    mentor = world.person(TG.mentor);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  // ── Хелперы ──

  /** /start → «🛠️ Менторинг»: экран «Мои потоки». */
  async function openMyStreams(person: BotPerson): Promise<void> {
    await person.say('/start');
    await person.press(MENTORING);
  }

  /** Карточка потока из списка ментора (с включением завершённых по просьбе). */
  async function openStreamCard(
    person: BotPerson,
    row: string,
    opts: { completed?: boolean } = {},
  ): Promise<void> {
    await openMyStreams(person);
    if (opts.completed) await person.press(COMPLETED_FILTER);
    await pressRow(person, row);
  }

  /** Строка списка: «Мои потоки» листаются по восемь, поэтому ищем её и на следующих страницах. */
  async function pressRow(person: BotPerson, row: string): Promise<void> {
    while (!labelsOfLast(person).includes(row)) {
      if (!labelsOfLast(person).includes(NEXT_PAGE)) {
        throw new Error(`нет строки «${row}» в «Моих потоках»`);
      }
      await person.press(NEXT_PAGE);
    }
    await person.press(row);
  }

  /** Карточка потока из публичного каталога: школа → потоки (листание) → строка. */
  async function openFromCatalog(
    person: BotPerson,
    row: string,
  ): Promise<void> {
    await person.say('/start');
    await person.press('🏫 Школа');
    await person.press('📚 Потоки');
    while (!labelsOfLast(person).includes(row)) {
      if (!labelsOfLast(person).includes(NEXT_PAGE)) {
        throw new Error(`нет строки «${row}» в каталоге потоков`);
      }
      await person.press(NEXT_PAGE);
    }
    await person.press(row);
  }

  /** Поток после сценария: статус — глазами ментора-владельца. */
  async function streamState(key: string) {
    const owner = await world.app.userByTelegramId(TG.mentor);
    return expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        GetStreamUcDef.command({ streamId: streamId(key) }),
        owner,
        testTrace(),
      ),
    );
  }

  /** Запись студента после сценария. */
  async function studentRecord(key: string) {
    const owner = await world.app.userByTelegramId(TG.mentor);
    return expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        GetStudentProgressUcDef.command({ studentId: studentId(key) }),
        owner,
        testTrace(),
      ),
    ).student;
  }

  /** Другой человек меняет поток мимо открытой карточки: карточка устаревает. */
  async function changeBehindCard(
    key: string,
    action: 'activate' | 'complete',
  ): Promise<void> {
    const owner = await world.app.userByTelegramId(TG.mentor);
    const { apiApp } = world.app;
    if (action === 'activate') {
      expectOk(
        await apiApp.dispatch(
          StreamModuleDef,
          ActivateStreamUcDef.command({ streamId: streamId(key) }),
          owner,
          testTrace(),
        ),
      );
      return;
    }
    expectOk(
      await apiApp.dispatch(
        StreamModuleDef,
        CompleteStreamUcDef.command({ streamId: streamId(key) }),
        owner,
        testTrace(),
      ),
    );
  }

  // ── Запуск потока ──

  test('«🚀 Запустить» на наборе — подтверждение, «Нет» возвращает карточку, поток в наборе', async () => {
    await openStreamCard(mentor, '🟡 JS Core — набор');
    expect(labelsOfLast(mentor)).toContain(LAUNCH);

    await mentor.press(LAUNCH);

    expect(mentor.last().text).toContain('Запустить поток?');
    expect(mentor.last().text).toContain('Набор закроется');
    expect(labelsOfLast(mentor)).toEqual(expect.arrayContaining(['Да', 'Нет']));

    await mentor.press('Нет');

    expect(mentor.last().text).toContain('JS Core — набор');
    expect(labelsOfLast(mentor)).toContain(LAUNCH);
    expect((await streamState('stream-launch')).status).toBe('enrollment');
  });

  test('«Да» на подтверждении запуска — поток идёт, карточка перечитана, первый шаг выдан студентам', async () => {
    await openStreamCard(mentor, '🟡 JS Core — набор');
    expect(labelsOfLast(mentor)).toContain(LAUNCH);

    await mentor.press(LAUNCH);
    await mentor.press('Да');

    expect(mentor.last().text).toContain('JS Core — набор');
    expect(mentor.last().text).toContain('Идёт обучение');
    expect(labelsOfLast(mentor)).toContain(COMPLETE);
    expect(labelsOfLast(mentor)).not.toContain(LAUNCH);
    expect((await streamState('stream-launch')).status).toBe('active');
    const record = await studentRecord('stud-enrolled');
    expect(record.status).toBe('active');
    expect(record.steps).toHaveLength(1);
    expect(record.steps[0]?.stepId).toBe(STEP1_ID);
    expect(record.steps[0]?.status).toBe('issued');
  });

  // ── Завершение обучения ──

  test('«✅ Завершить» на идущем потоке — подтверждение, «Нет» возвращает карточку', async () => {
    await openStreamCard(mentor, '🔵 JS Core — идёт');
    expect(labelsOfLast(mentor)).toContain(COMPLETE);

    await mentor.press(COMPLETE);

    expect(mentor.last().text).toContain('Завершить поток?');
    expect(mentor.last().text).toContain('остановит обучение');
    expect(labelsOfLast(mentor)).toEqual(expect.arrayContaining(['Да', 'Нет']));

    await mentor.press('Нет');

    expect(mentor.last().text).toContain('JS Core — идёт');
    expect(labelsOfLast(mentor)).toContain(COMPLETE);
    expect((await streamState('stream-live')).status).toBe('active');
  });

  test('«Да» на подтверждении завершения — поток завершён, «✅ Завершить» с карточки ушло, «📁 В архив» появилось', async () => {
    await openStreamCard(mentor, '🔵 JS Core — к завершению');
    await mentor.press(COMPLETE);

    await mentor.press('Да');

    expect(mentor.last().text).toContain('JS Core — к завершению');
    expect(labelsOfLast(mentor)).not.toContain(COMPLETE);
    expect(labelsOfLast(mentor)).toContain(ARCHIVE);
    expect((await streamState('stream-complete')).status).toBe('completed');
  });

  test('завершение с учащимся — отказ «Нельзя завершить поток… ещё учатся» на карточке, статусы прежние', async () => {
    await openStreamCard(mentor, '🔵 JS Core — с учащимся');
    await mentor.press(COMPLETE);

    await mentor.press('Да');

    expect(mentor.last().text).toContain('Нельзя завершить поток');
    expect(mentor.last().text).toContain('есть студенты без исхода');
    expect(mentor.last().text).toContain('Сначала укажите исход каждому');
    expect(mentor.last().text).toContain('JS Core — с учащимся');
    expect((await streamState('stream-busy')).status).toBe('active');
    expect((await studentRecord('stud-busy')).status).toBe('active');
  });

  // ── Архив ──

  test('«📁 В архив» на завершённом потоке — подтверждение, «Нет» возвращает карточку', async () => {
    await openStreamCard(mentor, '🟢 JS Core — завершён', { completed: true });
    expect(labelsOfLast(mentor)).toContain(ARCHIVE);

    await mentor.press(ARCHIVE);

    expect(mentor.last().text).toContain('Отправить поток в архив?');
    expect(mentor.last().text).toContain('будет скрыт из витрины');
    expect(labelsOfLast(mentor)).toEqual(expect.arrayContaining(['Да', 'Нет']));

    await mentor.press('Нет');

    expect(mentor.last().text).toContain('JS Core — завершён');
    expect(labelsOfLast(mentor)).toContain(ARCHIVE);
    expect((await streamState('stream-done')).status).toBe('completed');
  });

  test('«Да» на подтверждении архива — поток в архиве, «📁 В архив» с карточки ушло', async () => {
    await openStreamCard(mentor, '🟢 JS Core — в архив', { completed: true });
    await mentor.press(ARCHIVE);

    await mentor.press('Да');

    expect(mentor.last().text).toContain('JS Core — в архив');
    expect(labelsOfLast(mentor)).not.toContain(ARCHIVE);
    expect((await streamState('stream-archive')).status).toBe('archived');
  });

  // ── Отказы домена на устаревшей карточке ──

  test('запуск на карточке, устаревшей после чужого запуска, — отказ домена на карточке, статус прежний', async () => {
    await openStreamCard(mentor, '🟡 JS Core — черновик');
    expect(labelsOfLast(mentor)).toContain(LAUNCH);
    await changeBehindCard('stream-not-ready', 'activate');

    await mentor.press(LAUNCH);
    await mentor.press('Да');

    expect(mentor.last().text).toContain('Недопустимый переход статуса');
    expect(mentor.last().text).toContain('не может быть запущен');
    expect((await streamState('stream-not-ready')).status).toBe('active');
  });

  test('завершение на карточке, устаревшей после чужого завершения, — отказ «не может быть завершён»', async () => {
    await openStreamCard(mentor, '🔵 JS Core — устаревший экран');
    await mentor.press(COMPLETE);
    await changeBehindCard('stream-wrong', 'complete');

    await mentor.press('Да');

    expect(mentor.last().text).toContain('Недопустимый переход статуса');
    expect(mentor.last().text).toContain('не может быть завершён');
    expect((await streamState('stream-wrong')).status).toBe('completed');
  });

  // ── Чужой ментор и админ ──

  test('чужой ментор — карточка чужого потока без кнопок запуска, завершения и архива; поток остался в наборе', async () => {
    const other = world.person(TG.otherMentor);

    await openFromCatalog(other, '🟡 JS Core — чужой');

    expect(other.last().text).toContain('JS Core — чужой');
    const buttons = labelsOfLast(other);
    expect(buttons.some((t) => t.includes('Запустить'))).toBe(false);
    expect(buttons.some((t) => t.includes('Завершить'))).toBe(false);
    expect(buttons.some((t) => t.includes('В архив'))).toBe(false);
    expect((await streamState('stream-foreign')).status).toBe('enrollment');
  });

  test('админ — lifecycle-кнопки на чужом потоке есть, в «Моих потоках» его нет', async () => {
    const admin = world.person(TG.admin);

    await openMyStreams(admin);
    expect(admin.last().text).toContain('Мои потоки');
    expect(admin.last().text).toContain('Потоков, которые ты ведёшь, пока нет');

    await openFromCatalog(admin, '🟡 JS Core — чужой');

    expect(admin.last().text).toContain('JS Core — чужой');
    expect(labelsOfLast(admin)).toContain(LAUNCH);
  });
});
