import { describe, expect, test } from 'bun:test';
import { GetModuleUcDef } from '@u7-scl/domain/course/contract';
import { ListScopeFactsUcDef } from '@u7-scl/domain/peer-review/contract';
import {
  CompleteStreamUcDef,
  DropStudentUcDef,
  GetStreamEnrollmentKeyUcDef,
  GetStudentInStreamUcDef,
  ListEnrollmentRequestsUcDef,
  StreamErrors,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ProfilePerson } from '@u7-scl/fe-app';
import { StreamCardScreenDef } from '@u7-scl/ui';
import { CoreErrors, ok } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import { COMMUNITY_URL } from '../streams-test-set.test-kit';
import {
  MENTOR,
  MODULE,
  MODULE_TITLE,
  movedTo,
  refuse,
  START,
  STUDENT_RECORD,
  StreamsWorld,
  streamId,
  streamOf,
  subjectContext,
  VIEWER,
} from '../streams-world.test-kit';

// Код карточки потока: данные собираются из шести чтений, права и признаки
// набора — только из ответа `getStream` и записи зрителя в этом потоке
// (`getStudentInStream`, DOM-18), модуль,
// ментор и отзывы — необязательные строки. «Записаться» — переход на экран
// записи, «Покинуть учёбу» — команда с подтверждением за своей живой записью
// в этом потоке. Транзит рантайма (переход, выход, подтверждение) проверен
// здесь один раз на модуль.
// старт — момент из `getStream` (дату и время по зоне места пишет вид), место —
// как есть;
// кодовое слово читает отдельный query — только когда человек вправе править
// (`canEditDescription` или `canEditEnrollment`); правка — одна кнопка
// «✏️ Изменить» на экран `streamEdit` (формы — `stream-edit.scode.test.ts`).
// Недоступное человеку скрыто: «Записаться» и «Что дальше?» видны, только когда
// их можно нажать.

const trace = requestTrace('r-act');
const STREAM = streamId(1);
const OTHER = streamId(2);

/** Поток набора с отзывами и тремя студентами, включая ушедшего. */
const world = () =>
  new StreamsWorld()
    .withStream(streamOf(1))
    .withMembers(STREAM, ['active', 'abandoned', 'advanced'])
    .withReviews(STREAM, 2);

/** Ментор потока: права управления заданы ответом `getStream`. */
const managed = (extra: Parameters<typeof streamOf>[1] = {}) =>
  new StreamsWorld().withStream(
    streamOf(1, {
      canManage: true,
      status: 'enrollment',
      canActivate: true,
      ...extra,
    }),
  );

const open = (kit: RuntimeKit, subject = VIEWER, id = STREAM) =>
  kit.runtime.open(
    StreamCardScreenDef.at({ streamId: id }),
    RuntimeKit.options(subjectContext(subject)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

/** Имена действий без «Профиля»: его видимость — отдельные тесты ниже. */
const actionNames = (screen: Opened) =>
  screen
    .view()
    .actions.flatMap((action) =>
      action.name === 'profile' ? [] : [action.name],
    );

const actionOf = (screen: Opened, name: string) =>
  screen.view().actions.find((action) => action.name === name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

describe('карточка потока — данные', () => {
  test('зритель: название, описание, ментор с адресом сообщества, старт, студенты, статус, модуль, отзывы и признаки из ответов чтений', async () => {
    const kit = world().kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      title: 'Поток 1',
      description: 'Описание потока 1',
      mentor: {
        person: ProfilePerson.of(world().mentorView()),
        communityUrl: COMMUNITY_URL,
      },
      startDate: START,
      studentsCount: 3,
      statusLabel: '🟡 Набор открыт',
      moduleTitle: MODULE_TITLE,
      hasReviews: true,
      isEnrolling: true,
      acceptsEntry: true,
      canManage: false,
      canActivate: false,
      canComplete: false,
      canArchive: false,
      canEditDescription: false,
      canEditEnrollment: false,
      canChooseNext: false,
      requiresEnrollmentKey: false,
      version: 1,
    });
    expect(callsOf(kit, 'getModule').map((call) => call.input)).toEqual([
      { moduleId: MODULE },
    ]);
    expect(callsOf(kit, 'getUsersByIds').map((call) => call.input)).toEqual([
      { userIds: [MENTOR] },
    ]);
    expect(callsOf(kit, 'listScopeFacts').map((call) => call.input)).toEqual([
      { scopeId: STREAM },
    ]);
    expect(
      callsOf(kit, 'getStudentInStream').map((call) => call.input),
    ).toEqual([{ streamId: STREAM }]);
    expect([...new Set(kit.ucs.names())].sort()).toEqual([
      'getModule',
      'getStream',
      'getStreamMembers',
      'getStudentInStream',
      'getUsersByIds',
      'listScopeFacts',
    ]);
  });

  test('подпись статуса — по статусу потока: идёт, завершён, в архиве', async () => {
    const labels = [];
    for (const status of ['active', 'completed', 'archived'] as const) {
      const kit = new StreamsWorld()
        .withStream(streamOf(1, { status, isEnrolling: false }))
        .kit();
      labels.push(
        (
          (await open(kit)).view().data as {
            statusLabel: string;
          }
        ).statusLabel,
      );
    }

    expect(labels).toEqual([
      '🔵 Идёт обучение',
      '🟢 Завершён',
      '⚫ Архивирован',
    ]);
  });

  test('отказ getModule (модуль не виден) — строки модуля нет, карточка открыта', async () => {
    const kit = world().kit();
    kit.ucs.answer(
      GetModuleUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({
          rule: 'canSeeUnpublished',
          denyMessage: 'Нет',
        }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect('moduleTitle' in (screen.view().data as object)).toBe(false);
  });

  test('профиля ментора нет — строки ментора нет, карточка открыта', async () => {
    const screen = await open(world().withoutMentor().kit());

    expect(screen.view().status).toBe('ready');
    expect('mentor' in (screen.view().data as object)).toBe(false);
  });

  test('отказ чтения профиля ментора — строки ментора нет, карточка открыта', async () => {
    const kit = world().kit();
    kit.ucs.answer(
      GetUsersByIdsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect('mentor' in (screen.view().data as object)).toBe(false);
  });

  test('отказ чтения фактов отзывов — как «отзывов нет»', async () => {
    const kit = world().kit();
    kit.ucs.answer(
      ListScopeFactsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({ hasReviews: false });
    expect(actionNames(screen)).not.toContain('reviews');
  });

  test('поток не найден — экран закрыт отказом с кодом потока', async () => {
    const screen = await open(world().kit(), VIEWER, streamId(9));

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STREAM_NOT_FOUND' },
    });
  });
});

describe('карточка потока — «Профиль» ментора', () => {
  test('профиль ментора прочитан: «Профиль» доступен', async () => {
    const screen = await open(world().kit());

    expect(actionOf(screen, 'profile')?.availability).toEqual({
      kind: 'available',
    });
  });

  test('профиля ментора нет (пустой ответ): «Профиль» скрыт', async () => {
    const screen = await open(world().withoutMentor().kit());

    expect(actionOf(screen, 'profile')).toBeUndefined();
  });

  test('«Профиль» ведёт на профиль ментора потока', async () => {
    const screen = await open(world().kit());

    const outcome = await screen.act({ action: 'profile', revision: 1, trace });

    expect(outcome).toEqual(movedTo('profile', { userId: MENTOR }));
  });
});

describe('карточка потока — действия по ролям', () => {
  test('зритель: программа, детали, студенты, отзывы и «Записаться» — доступна', async () => {
    const screen = await open(world().kit());

    expect(actionNames(screen)).toEqual([
      'program',
      'details',
      'students',
      'reviews',
      'enroll',
      'mainMenu',
    ]);
    expect(actionOf(screen, 'enroll')?.availability).toEqual({
      kind: 'available',
    });
  });

  test('студент этого потока: «Записаться» и «Что дальше?» (ещё учится) скрыты, «Покинуть учёбу» доступна, id записи — в данных', async () => {
    const kit = world().withActive(VIEWER, STREAM).kit();

    const screen = await open(kit);

    expect(actionNames(screen)).toEqual([
      'program',
      'details',
      'students',
      'reviews',
      'drop',
      'mainMenu',
    ]);
    expect(actionOf(screen, 'drop')?.availability).toEqual({
      kind: 'available',
    });
    expect(screen.view().data).toMatchObject({
      activeStudentId: STUDENT_RECORD,
    });
  });

  test('живая запись только в другом потоке: «Записаться» видна и доступна, «Покинуть учёбу» скрыта, записи этого потока в данных нет', async () => {
    const kit = world().withStream(streamOf(2)).withActive(VIEWER, OTHER).kit();

    const screen = await open(kit);

    expect(actionNames(screen)).toContain('enroll');
    expect(actionOf(screen, 'enroll')?.availability).toEqual({
      kind: 'available',
    });
    expect(actionNames(screen)).not.toContain('drop');
    expect('activeStudentId' in (screen.view().data as object)).toBe(false);
  });

  test('две живые записи (этот поток и другой): запись берётся из этого потока — «Покинуть учёбу» доступна, «Записаться» скрыта', async () => {
    const kit = world()
      .withStream(streamOf(2))
      .withActive(VIEWER, OTHER)
      .withRecord(STREAM, 'active')
      .withGroupInvite(INVITE)
      .kit();

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({
      activeStudentId: STUDENT_RECORD,
      groupInviteUrl: INVITE,
    });
    expect(actionNames(screen)).not.toContain('enroll');
    expect(actionOf(screen, 'drop')?.availability).toEqual({
      kind: 'available',
    });
  });

  test.each(['abandoned', 'advanced', 'requested'] as const)(
    'запись этого потока без живой (%s) при живой записи в другом: «Записаться» видна, записи в данных нет',
    async (status) => {
      const kit = world()
        .withStream(streamOf(2))
        .withActive(VIEWER, OTHER)
        .withRecord(STREAM, status)
        .kit();

      const screen = await open(kit);

      expect('activeStudentId' in (screen.view().data as object)).toBe(false);
      expect(actionNames(screen)).toContain('enroll');
      expect(actionNames(screen)).not.toContain('drop');
    },
  );

  test('поток идёт: «Записаться» видна (вход заявкой) — по acceptsEntry, а не по isEnrolling', async () => {
    const kit = new StreamsWorld()
      .withStream(streamOf(1, { status: 'active', isEnrolling: false }))
      .kit();

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({
      isEnrolling: false,
      acceptsEntry: true,
    });
    expect(actionNames(screen)).toContain('enroll');
    expect(actionOf(screen, 'enroll')?.availability).toEqual({
      kind: 'available',
    });
  });

  test.each(['completed', 'archived'] as const)(
    'поток %s (acceptsEntry false): «Записаться» скрыта — статус потока виден в тексте карточки',
    async (status) => {
      const kit = new StreamsWorld()
        .withStream(streamOf(1, { status, isEnrolling: false }))
        .kit();

      const screen = await open(kit);

      expect(screen.view().data).toMatchObject({ acceptsEntry: false });
      expect(actionNames(screen)).not.toContain('enroll');
    },
  );

  test.each(['requested', 'declined'] as const)(
    'заявка (%s) в идущем потоке: «Записаться» не прячется, «Что дальше?» нет, canChooseNext false — заявка в списки выпускников не попадает',
    async (status) => {
      const world = new StreamsWorld().withStream(
        streamOf(1, { status: 'active', isEnrolling: false }),
      );
      const kit =
        status === 'declined'
          ? world.withDeclinedRecord(STREAM, 'Нет мест').kit()
          : world.withRecord(STREAM, status).kit();

      const screen = await open(kit);

      expect(screen.view().data).toMatchObject({ canChooseNext: false });
      expect(actionNames(screen)).toContain('enroll');
      expect(actionNames(screen)).not.toContain('chooseNext');
    },
  );

  test('без отзывов «💬 Отзывы» скрыта', async () => {
    const screen = await open(new StreamsWorld().withStream(streamOf(1)).kit());

    expect(screen.view().data).toMatchObject({ hasReviews: false });
    expect(actionNames(screen)).toEqual([
      'program',
      'details',
      'students',
      'enroll',
      'mainMenu',
    ]);
  });

  test('ментор набора: запуск и «К моим потокам», «Записаться» скрыта', async () => {
    const screen = await open(managed().kit(), MENTOR);

    expect(actionNames(screen)).toEqual([
      'program',
      'details',
      'students',
      'activate',
      'myStreams',
      'mainMenu',
    ]);
  });

  test('ментор идущего потока: только «Завершить»', async () => {
    const world = managed({
      status: 'active',
      isEnrolling: false,
      canActivate: false,
      canComplete: true,
    });

    const screen = await open(world.kit(), MENTOR);

    expect(actionNames(screen)).toEqual([
      'program',
      'details',
      'students',
      'complete',
      'myStreams',
      'mainMenu',
    ]);
  });

  test('ментор завершённого потока: только «В архив»', async () => {
    const world = managed({
      status: 'completed',
      isEnrolling: false,
      canActivate: false,
      canArchive: true,
    });

    const screen = await open(world.kit(), MENTOR);

    expect(actionNames(screen)).toEqual([
      'program',
      'details',
      'students',
      'archive',
      'myStreams',
      'mainMenu',
    ]);
  });
});

describe('карточка потока — переходы и выходы', () => {
  test('«Программа» — переход на корень программы этого потока', async () => {
    const screen = await open(world().kit());

    const outcome = await screen.act({ action: 'program', revision: 1, trace });

    expect(outcome).toEqual(movedTo('streamProgram', { streamId: STREAM }));
  });

  test('«Студенты» — переход на список студентов этого потока', async () => {
    const screen = await open(world().kit());

    const outcome = await screen.act({
      action: 'students',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamStudents', { streamId: STREAM }));
  });

  test('«Записаться» — переход на экран записи этого потока: адрес — только поток, счёта попыток в нём нет', async () => {
    const screen = await open(world().kit());

    const outcome = await screen.act({ action: 'enroll', revision: 1, trace });

    expect(outcome).toEqual(movedTo('streamEnroll', { streamId: STREAM }));
  });

  test('«К моим потокам» — переход на экран «Мои потоки» ментора', async () => {
    const screen = await open(managed().kit(), MENTOR);

    const outcome = await screen.act({
      action: 'myStreams',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('mentorStreams', {}));
  });

  test('«Главное меню» — выход без данных', async () => {
    const screen = await open(world().kit());

    const outcome = await screen.act({
      action: 'mainMenu',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'exited', exit: 'mainMenu' });
  });

  test('«Детали» — переход на детали этого потока', async () => {
    const screen = await open(world().kit());

    const outcome = await screen.act({ action: 'details', revision: 1, trace });

    expect(outcome).toEqual(movedTo('streamDetails', { streamId: STREAM }));
  });

  test('«Отзывы» — переход на первую карточку отзывов потока', async () => {
    const screen = await open(world().kit());

    const outcome = await screen.act({ action: 'reviews', revision: 1, trace });

    expect(outcome).toEqual(
      movedTo('scopeReviews', { streamId: STREAM, page: 0 }),
    );
  });
});

describe('карточка потока — запуск, завершение, архив', () => {
  test('«Запустить» — сначала подтверждение без вызова, с подтверждением поток идёт, экран тот же с новыми действиями', async () => {
    const kit = managed().kit();
    const screen = await open(kit, MENTOR);

    const asked = await screen.act({ action: 'activate', revision: 1, trace });

    expect(asked).toEqual({
      kind: 'confirm',
      label: '🚀 Запустить поток?',
      description:
        'Набор закроется, студенты получат первый шаг. Вернуть поток в набор нельзя.',
    });
    expect(callsOf(kit, 'activateStream')).toEqual([]);

    const outcome = await screen.act({
      action: 'activate',
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'activateStream').map((call) => call.input)).toEqual([
      { streamId: STREAM },
    ]);
    expect(screen.view().data).toMatchObject({
      statusLabel: '🔵 Идёт обучение',
      isEnrolling: false,
    });
    expect(actionNames(screen)).toContain('complete');
    expect(actionNames(screen)).not.toContain('activate');
  });

  test('«Завершить» — сначала подтверждение без вызова, с подтверждением поток завершён', async () => {
    const kit = managed({
      status: 'active',
      isEnrolling: false,
      canActivate: false,
      canComplete: true,
    }).kit();
    const screen = await open(kit, MENTOR);

    const asked = await screen.act({ action: 'complete', revision: 1, trace });

    expect(asked).toEqual({
      kind: 'confirm',
      label: '⚠️ Завершить поток?',
      description:
        'Это действие остановит обучение для всех студентов. Поток нельзя будет перезапустить.',
    });
    expect(callsOf(kit, 'completeStream')).toEqual([]);

    const done = await screen.act({
      action: 'complete',
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(done).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'completeStream').map((call) => call.input)).toEqual([
      { streamId: STREAM },
    ]);
    expect(screen.view().data).toMatchObject({
      statusLabel: '🟢 Завершён',
      canComplete: false,
      canArchive: true,
    });
  });

  test('«В архив» — сначала подтверждение без вызова, с подтверждением поток в архиве', async () => {
    const kit = managed({
      status: 'completed',
      isEnrolling: false,
      canActivate: false,
      canArchive: true,
    }).kit();
    const screen = await open(kit, MENTOR);

    const asked = await screen.act({ action: 'archive', revision: 1, trace });

    expect(asked).toEqual({
      kind: 'confirm',
      label: '⚠️ Отправить поток в архив?',
      description:
        'Поток будет скрыт из витрины. Студенты потеряют доступ к обучению.',
    });
    expect(callsOf(kit, 'archiveStream')).toEqual([]);

    const done = await screen.act({
      action: 'archive',
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(done).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'archiveStream').map((call) => call.input)).toEqual([
      { streamId: STREAM },
    ]);
    expect(screen.view().data).toMatchObject({
      statusLabel: '⚫ Архивирован',
      canArchive: false,
    });
    expect(actionNames(screen)).not.toContain('archive');
  });

  test('отказ «студенты без исхода» — текст причины показан, экран и данные прежние', async () => {
    const kit = managed({
      status: 'active',
      isEnrolling: false,
      canActivate: false,
      canComplete: true,
    }).kit();
    kit.ucs.answer(
      CompleteStreamUcDef,
      refuse(
        StreamErrors.STUDENTS_IN_PROGRESS.make({
          pending: [{ userId: VIEWER, status: 'active' }],
        }),
      ),
    );
    const screen = await open(kit, MENTOR);
    const before = screen.view().data;

    const outcome = await screen.act({
      action: 'complete',
      confirmed: true,
      revision: 1,
      trace,
    });

    if (outcome.kind !== 'refused') throw new Error(`исход ${outcome.kind}`);
    expect(outcome.refusal.code).toBe('STREAM_STUDENTS_IN_PROGRESS');
    expect(outcome.refusal.text).toContain('есть студенты без исхода');
    expect(screen.view().data).toEqual(before);
    expect(screen.view().revision).toBe(1);
  });
});

describe('карточка потока — «Покинуть учёбу»', () => {
  const learner = () => world().withActive(VIEWER, STREAM);

  test('без живой записи, у ментора и при записи в другом потоке — скрыта', async () => {
    const strangers = [
      await open(world().kit()),
      await open(managed().kit(), MENTOR),
      await open(
        world().withStream(streamOf(2)).withActive(VIEWER, OTHER).kit(),
      ),
    ];

    for (const screen of strangers) {
      expect(actionNames(screen)).not.toContain('drop');
    }
  });

  test('сначала подтверждение с текстами хаба, UC не вызван', async () => {
    const kit = learner().kit();
    const screen = await open(kit);

    const asked = await screen.act({ action: 'drop', revision: 1, trace });

    expect(asked).toEqual({
      kind: 'confirm',
      label: 'Покинуть учёбу?',
      description:
        'Прогресс сохранится, но ментор больше не будет тебя сопровождать.',
    });
    expect(callsOf(kit, 'dropStudent')).toEqual([]);
  });

  test('с подтверждением — dropStudent с потоком и id своей записи, переход на «Вы покинули учёбу»', async () => {
    const kit = learner().kit();
    const screen = await open(kit);

    const done = await screen.act({
      action: 'drop',
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(callsOf(kit, 'dropStudent').map((call) => call.input)).toEqual([
      { streamId: STREAM, studentId: STUDENT_RECORD },
    ]);
    expect(done).toEqual(movedTo('streamLeft', { streamId: STREAM }));
  });

  test.each([
    ['STUDENT_NOT_STUDYING', StudentErrors.NOT_STUDYING.make()],
    ['STUDENT_NOT_FOUND', StudentErrors.NOT_FOUND.make()],
  ])(
    'отказ %s перехвачен: экран перечитан — записи нет, «Записаться» снова доступна',
    async (_code, error) => {
      const world = learner();
      const kit = world.kit();
      kit.ucs.answer(DropStudentUcDef, refuse(error));
      const screen = await open(kit);
      world.active.delete(VIEWER);

      const outcome = await screen.act({
        action: 'drop',
        confirmed: true,
        revision: 1,
        trace,
      });

      expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
      expect(actionNames(screen)).not.toContain('drop');
      expect(actionOf(screen, 'enroll')?.availability).toEqual({
        kind: 'available',
      });
      expect('activeStudentId' in (screen.view().data as object)).toBe(false);
    },
  );

  test('отказ прав домена (ACCESS_DENIED) не перехвачен — вид отказа беседы, перехода нет', async () => {
    const kit = learner().kit();
    kit.ucs.answer(
      DropStudentUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({
          rule: 'isSelf',
          denyMessage:
            'Отметить шаг или выйти из потока может только сам студент',
        }),
      ),
    );
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'drop',
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'ACCESS_DENIED', caught: false },
    });
  });
});

describe('карточка потока — «Что дальше?» выпускника', () => {
  test.each(['advanced', 'not_advanced'] as const)(
    'завершённая запись этого потока (%s): canChooseNext в данных, «🤔 Что дальше?» доступна — после «Отзывов», до «Главного меню»',
    async (status) => {
      const kit = world().withRecord(STREAM, status).kit();

      const screen = await open(kit);

      const names = actionNames(screen);
      expect(screen.view().data).toMatchObject({
        canChooseNext: true,
      });
      expect(names).toContain('chooseNext');
      expect(names.indexOf('chooseNext')).toBeGreaterThan(
        names.indexOf('reviews'),
      );
      expect(names.indexOf('chooseNext')).toBeLessThan(
        names.indexOf('mainMenu'),
      );
      expect(actionOf(screen, 'chooseNext')).toMatchObject({
        availability: { kind: 'available' },
      });
    },
  );

  test.each(['enrolled', 'active', 'abandoned'] as const)(
    'запись %s: canChooseNext false — «🤔 Что дальше?» скрыта до завершения потока',
    async (status) => {
      const screen = await open(world().withRecord(STREAM, status).kit());

      expect(screen.view().data).toMatchObject({
        canChooseNext: false,
      });
      expect(actionNames(screen)).not.toContain('chooseNext');
    },
  );

  test('зритель и ментор без записи: действия нет', async () => {
    const screens = [
      await open(world().kit()),
      await open(managed().kit(), MENTOR),
    ];

    for (const screen of screens) {
      expect(screen.view().data).toMatchObject({
        canChooseNext: false,
      });
      expect(actionNames(screen)).not.toContain('chooseNext');
    }
  });

  test('выпускник другого потока: на карточке этого потока действия нет, чтение — по потоку карточки', async () => {
    const kit = world()
      .withStream(streamOf(2))
      .withRecord(OTHER, 'advanced')
      .kit();

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({ canChooseNext: false });
    expect(actionNames(screen)).not.toContain('chooseNext');
    expect(
      callsOf(kit, 'getStudentInStream').map((call) => call.input),
    ).toEqual([{ streamId: STREAM }]);
  });

  test('отказ чтения своей записи — как «записи нет»: карточка открыта, действия нет', async () => {
    const kit = world().withRecord(STREAM, 'advanced').kit();
    kit.ucs.answer(
      GetStudentInStreamUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toMatchObject({
      canChooseNext: false,
    });
    expect(actionNames(screen)).not.toContain('chooseNext');
  });

  test('«🤔 Что дальше?» — переход на «Что дальше?» этого потока', async () => {
    const screen = await open(world().withRecord(STREAM, 'advanced').kit());

    const outcome = await screen.act({
      action: 'chooseNext',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamNext', { streamId: STREAM }));
  });
});

/** Поток набора, который правит человек: оба признака правки включены. */
const editable = (extra: Parameters<typeof streamOf>[1] = {}) =>
  new StreamsWorld().withStream(
    streamOf(1, {
      canEditDescription: true,
      canEditEnrollment: true,
      ...extra,
    }),
  );

/** Ответ query слова: слово из мира либо отказ (право читать слово тест не пересчитывает). */
const withKeyQuery = (
  world: StreamsWorld,
  refusal?: Parameters<typeof refuse>[0],
) => {
  const kit = world.kit();
  kit.ucs.answer(GetStreamEnrollmentKeyUcDef, (call) => {
    if (refusal !== undefined) return refuse(refusal);
    const key = world.keys.get((call.input as { streamId: string }).streamId);
    return ok(key === undefined ? {} : { enrollmentKey: key });
  });
  return kit;
};

const KEY = 'зимний-набор';

const INVITE = 'https://t.me/+schoolStudentsInvite';

/** Нет ли в данных карточки поля ссылки в группу. */
const hasInvite = (screen: Opened): boolean =>
  'groupInviteUrl' in (screen.view().data as object);

describe('карточка потока — «👥 Войти в группу»', () => {
  // Ссылку отдаёт `getGroupInvite` только тому, у кого есть основание;
  // карточка добавляет своё условие: кнопка — у своей живой записи этого потока.
  // Основания и ссылку школы экран не пересчитывает: во всех сценариях мир
  // отвечает ссылкой, а поле решает только запись человека.
  test.each(['enrolled', 'active'] as const)(
    'своя живая запись этого потока (%s) и ссылка пришла: groupInviteUrl в данных',
    async (status) => {
      const kit = world()
        .withGroupInvite(INVITE)
        .withRecord(STREAM, status)
        .withActive(VIEWER, STREAM)
        .kit();

      const screen = await open(kit);

      expect(screen.view().data).toMatchObject({ groupInviteUrl: INVITE });
      expect(callsOf(kit, 'getGroupInvite').map((call) => call.input)).toEqual([
        {},
      ]);
    },
  );

  test('живая запись есть, ссылка не пришла: поля нет', async () => {
    const screen = await open(world().withActive(VIEWER, STREAM).kit());

    expect(hasInvite(screen)).toBe(false);
  });

  test.each([
    ['выпускник (advanced): его вход — «Что дальше?»', 'advanced'],
    ['выпускник (not_advanced): его вход — «Что дальше?»', 'not_advanced'],
    ['ушедший (abandoned)', 'abandoned'],
  ] as const)('%s: кнопки нет даже при пришедшей ссылке', async (_, status) => {
    const screen = await open(
      world().withGroupInvite(INVITE).withRecord(STREAM, status).kit(),
    );

    expect(hasInvite(screen)).toBe(false);
    expect(JSON.stringify(screen.view())).not.toContain(INVITE);
  });

  test('гость без записи: кнопки нет даже при пришедшей ссылке', async () => {
    const screen = await open(world().withGroupInvite(INVITE).kit());

    expect(hasInvite(screen)).toBe(false);
    expect(JSON.stringify(screen.view())).not.toContain(INVITE);
  });

  test('живая запись в другом потоке: на карточке этого потока кнопки нет', async () => {
    const kit = world()
      .withGroupInvite(INVITE)
      .withStream(streamOf(2))
      .withActive(VIEWER, OTHER)
      .kit();

    const screen = await open(kit);

    expect(hasInvite(screen)).toBe(false);
  });

  test('ментор потока: кнопки нет даже при пришедшей ссылке', async () => {
    const screen = await open(managed().withGroupInvite(INVITE).kit(), MENTOR);

    expect(hasInvite(screen)).toBe(false);
  });

  test('организатор школы (правит, но без записи): кнопки нет даже при пришедшей ссылке', async () => {
    const screen = await open(
      withKeyQuery(
        new StreamsWorld()
          .withStream(
            streamOf(1, { canEditDescription: true, canEditEnrollment: true }),
          )
          .withGroupInvite(INVITE),
      ),
      MENTOR,
    );

    expect(hasInvite(screen)).toBe(false);
  });
});

describe('карточка потока — слово потока', () => {
  test('вправе править, слово задано: слово в данных, query зван один раз с потоком', async () => {
    const kit = withKeyQuery(
      editable().withKeyedStream(1, KEY, {
        canEditDescription: true,
        canEditEnrollment: true,
      }),
    );

    const screen = await open(kit, MENTOR);

    expect(screen.view().data).toMatchObject({
      requiresEnrollmentKey: true,
      enrollmentKey: KEY,
    });
    expect(callsOf(kit, 'getStreamEnrollmentKey').map((c) => c.input)).toEqual([
      { streamId: STREAM },
    ]);
  });

  test('вправе править, слова нет: ключа в данных нет, признак false', async () => {
    const kit = withKeyQuery(editable());

    const screen = await open(kit, MENTOR);

    expect(screen.view().data).toMatchObject({ requiresEnrollmentKey: false });
    expect('enrollmentKey' in (screen.view().data as object)).toBe(false);
    expect(callsOf(kit, 'getStreamEnrollmentKey')).toHaveLength(1);
  });

  test('только описание правится (идущий поток): слово тоже читается', async () => {
    const world = editable({
      status: 'active',
      isEnrolling: false,
      canEditEnrollment: false,
    }).withKeyedStream(1, KEY, {
      status: 'active',
      isEnrolling: false,
      canEditDescription: true,
    });
    const screen = await open(withKeyQuery(world), MENTOR);

    expect(screen.view().data).toMatchObject({ enrollmentKey: KEY });
  });

  test.each([
    ['зритель', false],
    ['студент этого потока', true],
  ])(
    '%s без права: query не зван, в данных признак, а слова нет',
    async (_, learner) => {
      const world = new StreamsWorld().withKeyedStream(1, KEY);
      if (learner) world.withActive(VIEWER, STREAM);
      const kit = withKeyQuery(world);

      const screen = await open(kit);

      expect(callsOf(kit, 'getStreamEnrollmentKey')).toEqual([]);
      expect(screen.view().data).toMatchObject({ requiresEnrollmentKey: true });
      expect('enrollmentKey' in (screen.view().data as object)).toBe(false);
      expect(JSON.stringify(screen.view())).not.toContain(KEY);
    },
  );

  test('отказ query у вправе править — не фатален: карточка открыта, слова нет', async () => {
    const world = editable().withKeyedStream(1, KEY, {
      canEditDescription: true,
      canEditEnrollment: true,
    });
    const kit = withKeyQuery(
      world,
      CoreErrors.ACCESS_DENIED.make({ rule: 'canEdit', denyMessage: 'Нет' }),
    );

    const screen = await open(kit, MENTOR);

    expect(screen.view().status).toBe('ready');
    expect('enrollmentKey' in (screen.view().data as object)).toBe(false);
  });
});

describe('карточка потока — «✏️ Изменить»', () => {
  test('без права правки кнопки нет', async () => {
    const screen = await open(world().kit());

    expect(actionNames(screen)).not.toContain('edit');
  });

  test.each([
    ['набор, правится всё', {}],
    [
      'поток идёт, правится только описание',
      { status: 'active', isEnrolling: false, canEditEnrollment: false },
    ],
  ] as const)('%s: одна кнопка «✏️ Изменить»', async (_name, extra) => {
    const screen = await open(withKeyQuery(editable(extra)), MENTOR);

    expect(actionNames(screen)).toContain('edit');
    expect(actionNames(screen)).not.toContain('editDescription');
    expect(actionNames(screen)).not.toContain('editStart');
    expect(actionNames(screen)).not.toContain('editKey');
  });

  test('архив: кнопки нет, хотя право правки у человека есть', async () => {
    const world = editable({
      status: 'archived',
      isEnrolling: false,
      canEditDescription: false,
      canEditEnrollment: false,
      canManage: true,
    });

    const screen = await open(withKeyQuery(world), MENTOR);

    expect(actionNames(screen)).not.toContain('edit');
  });

  test('организатор школы: правка есть, управления потоком (запуск, завершение, архив) нет', async () => {
    const world = editable({ canManage: false, canActivate: false });

    const screen = await open(withKeyQuery(world), MENTOR);

    expect(actionNames(screen)).toContain('edit');
    expect(actionNames(screen)).not.toContain('activate');
    expect(actionNames(screen)).not.toContain('myStreams');
  });

  test('«✏️ Изменить» — переход на правку этого потока', async () => {
    const screen = await open(withKeyQuery(editable()), MENTOR);

    expect(await screen.act({ action: 'edit', revision: 1, trace })).toEqual(
      movedTo('streamEdit', { streamId: STREAM }),
    );
  });
});

describe('карточка потока — «📨 Заявки»', () => {
  const requestOf = (i: number) => ({
    studentId: `00000000-0000-4000-8000-0000000e${String(i).padStart(4, '0')}`,
    userId: `00000000-0000-4000-8000-0000000a${String(i + 100).padStart(4, '0')}`,
    requestedAt: Date.UTC(2026, 9, 5, 9, i),
  });
  const many = (count: number) =>
    Array.from({ length: count }, (_, i) => requestOf(i + 1));

  /** Ментор потока: управляет и решает заявки (`canDecideRequests`). */
  const mentorWorld = (count: number) =>
    managed({ canDecideRequests: true }).withRequests(STREAM, many(count));

  const requestsCountOf = (screen: Opened) =>
    (screen.view().data as { requestsCount?: number }).requestsCount;

  test('ментор, заявок 3: в данных requestsCount 3, «Заявки» доступна, список читается один раз с потоком карточки', async () => {
    const kit = mentorWorld(3).kit();

    const screen = await open(kit, MENTOR);

    expect(requestsCountOf(screen)).toBe(3);
    expect(actionOf(screen, 'requests')?.availability).toEqual({
      kind: 'available',
    });
    expect(
      callsOf(kit, 'listEnrollmentRequests').map((call) => call.input),
    ).toEqual([{ streamId: STREAM }]);
  });

  test('N — длина списка без потолка: заявок 12 — requestsCount 12', async () => {
    const screen = await open(mentorWorld(12).kit(), MENTOR);

    expect(requestsCountOf(screen)).toBe(12);
  });

  test('ментор, заявок нет: requestsCount нет, кнопка скрыта', async () => {
    const screen = await open(mentorWorld(0).kit(), MENTOR);

    expect(requestsCountOf(screen)).toBeUndefined();
    expect(actionNames(screen)).not.toContain('requests');
  });

  test('админ (canManage true, canDecideRequests false): список не читается, поля и кнопки нет', async () => {
    const kit = managed().withRequests(STREAM, many(2)).kit();

    const screen = await open(kit, MENTOR);

    expect(callsOf(kit, 'listEnrollmentRequests')).toEqual([]);
    expect(requestsCountOf(screen)).toBeUndefined();
    expect(actionNames(screen)).not.toContain('requests');
  });

  test.each([
    ['зритель', false],
    ['студент этого потока', true],
  ])('%s: список не читается, кнопки нет', async (_, learner) => {
    const world = new StreamsWorld()
      .withStream(streamOf(1))
      .withRequests(STREAM, many(2));
    if (learner) world.withActive(VIEWER, STREAM);
    const kit = world.kit();

    const screen = await open(kit, VIEWER);

    expect(callsOf(kit, 'listEnrollmentRequests')).toEqual([]);
    expect(actionNames(screen)).not.toContain('requests');
  });

  test('отказ чтения списка у ментора: поля и кнопки нет, карточка открыта', async () => {
    const kit = mentorWorld(3).kit();
    kit.ucs.answer(
      ListEnrollmentRequestsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({
          rule: 'canDecideRequests',
          denyMessage: 'Нет',
        }),
      ),
    );

    const screen = await open(kit, MENTOR);

    expect(screen.view().status).toBe('ready');
    expect(requestsCountOf(screen)).toBeUndefined();
    expect(actionNames(screen)).not.toContain('requests');
  });

  test('«📨 Заявки» — переход на список заявок этого потока', async () => {
    const screen = await open(mentorWorld(2).kit(), MENTOR);

    expect(
      await screen.act({ action: 'requests', revision: 1, trace }),
    ).toEqual(movedTo('enrollmentRequests', { streamId: STREAM }));
  });
});
