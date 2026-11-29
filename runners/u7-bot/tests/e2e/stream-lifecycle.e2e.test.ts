import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  ActivateStreamUcDef,
  CompleteStreamUcDef,
  GetStreamUcDef,
  GetStudentProgressUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import { type BridgePerson, BridgeWorld } from '../helpers/bridge-world';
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
 * карточке и старые менторские коды из прошлых сообщений
 * (`mentor:view-stream-mentor:*`, `mentor:activate-stream:*`), которые ведут
 * на карточку и ничего не исполняют. Экраны и тексты карточки проверены в
 * `frontend/streams`; здесь — путь «Инструменты ментора → Мои потоки → строка
 * потока» и сквозное действие над потоком.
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

const ANCHOR = 'stream/bridge';
const MENTOR_TOOLS = '🛠️ Инструменты ментора';
const MY_STREAMS = '📋 Мои потоки';
const COMPLETED_TOGGLE = '🟢 Вкл. завершённые';
const LAUNCH = '🚀 Запустить';
const COMPLETE = '✅ Завершить';
const ARCHIVE = '📁 В архив';
const UNKNOWN_COMMAND = 'Неизвестная команда';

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
    telegramGroupId: `-10088888888${status === 'enrollment' ? '01' : '02'}`,
  };
}

const LIFECYCLE_WORLD: WorldDefinition = {
  ...CORE_EDUCATION_WORLD,
  name: 'stream-lifecycle-bridge',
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
const labelsOfLast = (person: BridgePerson) =>
  person
    .last()
    .keyboard.flat()
    .map((button) => button.text);

describe('E2E: жизненный цикл потока — запуск, завершение, архив', () => {
  let world: BridgeWorld;
  let mentor: BridgePerson;

  beforeEach(async () => {
    world = await BridgeWorld.create('stream-lifecycle-e2e', {
      world: LIFECYCLE_WORLD,
    });
    mentor = world.person(TG.mentor);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  // ── Хелперы ──

  /** /start → «🛠️ Инструменты ментора» → «📋 Мои потоки». */
  async function openMyStreams(person: BridgePerson): Promise<void> {
    await person.say('/start');
    await person.press(MENTOR_TOOLS);
    await person.press(MY_STREAMS);
  }

  /** Карточка потока из списка ментора (с включением завершённых по просьбе). */
  async function openStreamCard(
    person: BridgePerson,
    row: string,
    opts: { completed?: boolean } = {},
  ): Promise<void> {
    await openMyStreams(person);
    if (opts.completed) await person.press(COMPLETED_TOGGLE);
    await person.press(row);
  }

  /**
   * Прошлая кнопка `code` в сообщении старого механизма, нажатая после
   * перезапуска бота (`mentor:*` — коды прошлых менторских карточек).
   */
  async function tapOld(tg: number, code: string): Promise<BridgePerson> {
    const planted = await world.plantLegacyScreen(
      tg,
      { path: 'mentor/my-streams', seq: 4 },
      { text: 'Кнопка из прошлого', code },
    );
    world = await world.restart();
    const person = world.person(tg);
    await person.tap(planted.data, planted.line.message_id);
    return person;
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

  test('P4-09: «🚀 Запустить» на наборе — поток идёт, карточка перечитана, первый шаг выдан студентам', async () => {
    await openStreamCard(mentor, '🟡 JS Core — набор');
    expect(labelsOfLast(mentor)).toContain(LAUNCH);

    await mentor.press(LAUNCH);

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

  test('P4-10: «✅ Завершить» на идущем потоке — подтверждение, «Нет» возвращает карточку', async () => {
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

  test('P4-11: «Да» на подтверждении завершения — поток завершён, «✅ Завершить» с карточки ушло, «📁 В архив» появилось', async () => {
    await openStreamCard(mentor, '🔵 JS Core — к завершению');
    await mentor.press(COMPLETE);

    await mentor.press('Да');

    expect(mentor.last().text).toContain('JS Core — к завершению');
    expect(labelsOfLast(mentor)).not.toContain(COMPLETE);
    expect(labelsOfLast(mentor)).toContain(ARCHIVE);
    expect((await streamState('stream-complete')).status).toBe('completed');
  });

  test('P4-12: завершение с учащимся — отказ «Нельзя завершить поток… ещё учатся» на карточке, статусы прежние', async () => {
    await openStreamCard(mentor, '🔵 JS Core — с учащимся');
    await mentor.press(COMPLETE);

    await mentor.press('Да');

    expect(mentor.last().text).toContain('Нельзя завершить поток');
    expect(mentor.last().text).toContain('есть студенты без исхода');
    expect(mentor.last().text).toContain('Сначала укажите исход для каждого');
    expect(mentor.last().text).toContain('JS Core — с учащимся');
    expect((await streamState('stream-busy')).status).toBe('active');
    expect((await studentRecord('stud-busy')).status).toBe('active');
  });

  // ── Архив ──

  test('P4-13: «📁 В архив» на завершённом потоке — подтверждение, «Нет» возвращает карточку', async () => {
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

  test('P4-14: «Да» на подтверждении архива — поток в архиве, «📁 В архив» с карточки ушло', async () => {
    await openStreamCard(mentor, '🟢 JS Core — в архив', { completed: true });
    await mentor.press(ARCHIVE);

    await mentor.press('Да');

    expect(mentor.last().text).toContain('JS Core — в архив');
    expect(labelsOfLast(mentor)).not.toContain(ARCHIVE);
    expect((await streamState('stream-archive')).status).toBe('archived');
  });

  // ── Отказы домена на устаревшей карточке ──

  test('P4-15: запуск на карточке, устаревшей после чужого запуска, — отказ домена на карточке, статус прежний', async () => {
    await openStreamCard(mentor, '🟡 JS Core — черновик');
    expect(labelsOfLast(mentor)).toContain(LAUNCH);
    await changeBehindCard('stream-not-ready', 'activate');

    await mentor.press(LAUNCH);

    expect(mentor.last().text).toContain('Недопустимый переход статуса');
    expect(mentor.last().text).toContain('не может быть запущен');
    expect((await streamState('stream-not-ready')).status).toBe('active');
  });

  test('P4-15: завершение на карточке, устаревшей после чужого завершения, — отказ «не может быть завершён»', async () => {
    await openStreamCard(mentor, '🔵 JS Core — устаревший экран');
    await mentor.press(COMPLETE);
    await changeBehindCard('stream-wrong', 'complete');

    await mentor.press('Да');

    expect(mentor.last().text).toContain('Недопустимый переход статуса');
    expect(mentor.last().text).toContain('не может быть завершён');
    expect((await streamState('stream-wrong')).status).toBe('completed');
  });

  // ── Старые менторские коды из прошлых сообщений ──

  const OLD_CARD_CODES: ReadonlyArray<readonly [string, string]> = [
    ['view', 'mentor:view-stream-mentor:view'],
    ['complete', 'mentor:view-stream-mentor:complete'],
    ['complete-confirm', 'mentor:view-stream-mentor:complete-confirm'],
    ['archive', 'mentor:view-stream-mentor:archive'],
    ['archive-confirm', 'mentor:view-stream-mentor:archive-confirm'],
    ['activate', 'mentor:activate-stream:activate'],
  ];

  for (const [action, prefix] of OLD_CARD_CODES) {
    test(`P4-15: старый код ${action} — карточка потока беседы, ни запуска, ни завершения, ни архива`, async () => {
      const owner = await tapOld(
        TG.mentor,
        `${prefix}:${streamId('stream-complete')}`,
      );

      expect(owner.last().text).toContain('JS Core — к завершению');
      expect(labelsOfLast(owner)).toContain(COMPLETE);
      expect(world.dialogOf(TG.mentor)?.path).toBe(ANCHOR);
      expect((await streamState('stream-complete')).status).toBe('active');
    });
  }

  test('P4-15: старый код students — экран монитора mentor, а не карточка: список студентов потока', async () => {
    const owner = await tapOld(
      TG.mentor,
      `mentor:view-stream-mentor:students:${streamId('stream-complete')}`,
    );

    expect(owner.last().text).toContain('Студенты потока');
    expect(world.dialogOf(TG.mentor)?.path).toBe('mentor/monitor');
    expect((await streamState('stream-complete')).status).toBe('active');
  });

  test('P4-15: старый код activate на наборе — карточка с «🚀 Запустить», поток остался в наборе', async () => {
    const owner = await tapOld(
      TG.mentor,
      `mentor:activate-stream:activate:${streamId('stream-launch')}`,
    );

    expect(owner.last().text).toContain('JS Core — набор');
    expect(labelsOfLast(owner)).toContain(LAUNCH);
    expect((await streamState('stream-launch')).status).toBe('enrollment');
    expect((await studentRecord('stud-enrolled')).status).toBe('enrolled');
  });

  test('P4-15: старый код archive-confirm на завершённом потоке — карточка с «📁 В архив», архива нет', async () => {
    const owner = await tapOld(
      TG.mentor,
      `mentor:view-stream-mentor:archive-confirm:${streamId('stream-done')}`,
    );

    expect(owner.last().text).toContain('JS Core — завершён');
    expect(labelsOfLast(owner)).toContain(ARCHIVE);
    expect((await streamState('stream-done')).status).toBe('completed');
  });

  test('P4-15: старый код program — программа потока беседы, details — детали', async () => {
    const program = await tapOld(
      TG.mentor,
      `mentor:view-stream-mentor:program:${streamId('stream-live')}`,
    );
    expect(program.last().text).toContain('Программа модуля');
    expect(world.dialogOf(TG.mentor)?.path).toBe(ANCHOR);

    const details = await tapOld(
      TG.mentor,
      `mentor:view-stream-mentor:details:${streamId('stream-live')}`,
    );
    expect(details.last().text).toContain('Детали: JS Core — идёт');
    expect(world.dialogOf(TG.mentor)?.path).toBe(ANCHOR);
  });

  test('P4-15: старый менторский код с id не uuid — «Неизвестная команда», экран потока не открывается', async () => {
    for (const code of [
      'mentor:view-stream-mentor:view:не-uuid',
      'mentor:view-stream-mentor:program:не-uuid',
      'mentor:activate-stream:activate:не-uuid',
    ]) {
      const owner = await tapOld(TG.mentor, code);

      expect(owner.last().text).toContain(UNKNOWN_COMMAND);
      expect(world.dialogOf(TG.mentor)?.path).not.toBe(ANCHOR);
    }
  });

  // ── Чужой ментор и админ ──

  test('P4-16: чужой ментор — lifecycle-кнопок нет, старый код запуска чужого потока его не запускает', async () => {
    const other = await tapOld(
      TG.otherMentor,
      `mentor:view-stream-mentor:view:${streamId('stream-foreign')}`,
    );

    expect(other.last().text).toContain('JS Core — чужой');
    const buttons = labelsOfLast(other);
    expect(buttons.some((t) => t.includes('Запустить'))).toBe(false);
    expect(buttons.some((t) => t.includes('Завершить'))).toBe(false);
    expect(buttons.some((t) => t.includes('В архив'))).toBe(false);

    const again = await tapOld(
      TG.otherMentor,
      `mentor:activate-stream:activate:${streamId('stream-foreign')}`,
    );

    expect(again.last().text).toContain('JS Core — чужой');
    expect(labelsOfLast(again).some((t) => t.includes('Запустить'))).toBe(
      false,
    );
    expect((await streamState('stream-foreign')).status).toBe('enrollment');
  });

  test('P4-69: админ — lifecycle-кнопки на чужом потоке есть, в «Моих потоках» его нет', async () => {
    const admin = world.person(TG.admin);

    await openMyStreams(admin);
    expect(admin.last().text).toContain('Мои потоки');
    expect(admin.last().text).toContain('У вас пока нет потоков');

    world = await world.restart();
    const owner = await tapOld(
      TG.admin,
      `mentor:view-stream-mentor:view:${streamId('stream-foreign')}`,
    );

    expect(owner.last().text).toContain('JS Core — чужой');
    expect(labelsOfLast(owner)).toContain(LAUNCH);
    expect(world.dialogOf(TG.admin)?.path).toBe(ANCHOR);
  });
});
