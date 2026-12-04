import { describe, expect, test } from 'bun:test';
import { GetModuleUcDef } from '@u7-scl/domain/course/contract';
import { ListScopeFactsUcDef } from '@u7-scl/domain/peer-review/contract';
import {
  CompleteStreamUcDef,
  DropStudentUcDef,
  EditStreamUcDef,
  GetStreamEnrollmentKeyUcDef,
  GetStudentInStreamUcDef,
  StreamErrors,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { StreamCardScreenDef } from '@u7-scl/ui';
import { CoreErrors, ok } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  MENTOR,
  MENTOR_NAME,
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
// набора — только из ответа `getStream` и `getActiveStudent` (DOM-18), модуль,
// ментор и отзывы — необязательные строки. «Записаться» — переход на экран
// записи, «Покинуть учёбу» — команда с подтверждением за своей живой записью
// в этом потоке. Транзит рантайма (переход, выход, подтверждение) проверен
// здесь один раз на модуль.
// старт — момент из `getStream` (дату и время по зоне места пишет вид), место —
// как есть;
// кодовое слово читает отдельный query — только когда человек вправе править
// (`canEditDescription` или `canEditEnrollment`); «✏️ Описание» и «✏️ Набор» —
// формы на карточке, версия потока едет в UC (D-57), `done` остаётся на карточке.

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

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const actionOf = (screen: Opened, name: string) =>
  screen.view().actions.find((action) => action.name === name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

describe('карточка потока — данные', () => {
  test('зритель: название, описание, ментор, старт, студенты, статус, модуль, отзывы и признаки из ответов чтений', async () => {
    const kit = world().kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      title: 'Поток 1',
      description: 'Описание потока 1',
      mentorName: MENTOR_NAME,
      startDate: START,
      studentsCount: 3,
      statusLabel: '🟡 Набор открыт',
      moduleTitle: MODULE_TITLE,
      hasReviews: true,
      isEnrolling: true,
      canManage: false,
      canActivate: false,
      canComplete: false,
      canArchive: false,
      canEditDescription: false,
      canEditEnrollment: false,
      canChooseNext: false,
      hasOwnRecord: false,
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
    expect(callsOf(kit, 'getActiveStudent').map((call) => call.input)).toEqual([
      { userId: VIEWER },
    ]);
    expect(
      callsOf(kit, 'getStudentInStream').map((call) => call.input),
    ).toEqual([{ streamId: STREAM }]);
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
    expect('mentorName' in (screen.view().data as object)).toBe(false);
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
    expect('mentorName' in (screen.view().data as object)).toBe(false);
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

  test('студент этого потока: «Записаться» скрыта, «Что дальше?» на своём месте в ряду, «Покинуть учёбу» доступна, id записи — в данных', async () => {
    const kit = world().withActive(VIEWER, STREAM).kit();

    const screen = await open(kit);

    expect(actionNames(screen)).toEqual([
      'program',
      'details',
      'students',
      'reviews',
      'chooseNext',
      'drop',
      'mainMenu',
    ]);
    expect(actionOf(screen, 'drop')?.availability).toEqual({
      kind: 'available',
    });
    expect(screen.view().data).toMatchObject({
      activeStreamId: STREAM,
      activeStudentId: STUDENT_RECORD,
    });
  });

  test('студент другого потока: «Записаться» отключена с причиной', async () => {
    const kit = world().withStream(streamOf(2)).withActive(VIEWER, OTHER).kit();

    const screen = await open(kit);

    expect(actionNames(screen)).toContain('enroll');
    expect(actionNames(screen)).not.toContain('drop');
    expect(actionOf(screen, 'enroll')?.availability).toEqual({
      kind: 'disabled',
      text: StudentErrors.ALREADY_STUDYING.label,
    });
    expect('activeStudentId' in (screen.view().data as object)).toBe(false);
  });

  test('ответ без потока (поле stream пусто, запись есть) — «Записаться» отключена по потоку записи', async () => {
    const kit = world().withActive(VIEWER, OTHER).kit();

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({ activeStreamId: OTHER });
    expect(actionNames(screen)).not.toContain('drop');
    expect(actionOf(screen, 'enroll')?.availability).toEqual({
      kind: 'disabled',
      text: StudentErrors.ALREADY_STUDYING.label,
    });
  });

  test('набор закрыт: «Записаться» отключена причиной домена', async () => {
    const kit = new StreamsWorld()
      .withStream(streamOf(1, { status: 'active', isEnrolling: false }))
      .kit();

    const screen = await open(kit);

    expect(actionOf(screen, 'enroll')?.availability).toEqual({
      kind: 'disabled',
      text: StudentErrors.ENROLLMENT_CLOSED.label,
    });
  });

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

  test('«Студенты» — выход с потоком', async () => {
    const screen = await open(world().kit());

    const outcome = await screen.act({
      action: 'students',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({
      kind: 'exited',
      exit: 'students',
      data: { streamId: STREAM },
    });
  });

  test('«Записаться» — переход на экран записи этого потока: адрес — только поток, счёта попыток в нём нет', async () => {
    const screen = await open(world().kit());

    const outcome = await screen.act({ action: 'enroll', revision: 1, trace });

    expect(outcome).toEqual(movedTo('streamEnroll', { streamId: STREAM }));
  });

  test('«К моим потокам» — выход без данных', async () => {
    const screen = await open(managed().kit(), MENTOR);

    const outcome = await screen.act({
      action: 'myStreams',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'exited', exit: 'myStreams' });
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
  test('«Запустить» — без подтверждения, поток идёт, экран тот же с новыми действиями', async () => {
    const kit = managed().kit();
    const screen = await open(kit, MENTOR);

    const outcome = await screen.act({
      action: 'activate',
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
        hasOwnRecord: true,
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
    'запись %s: canChooseNext false, hasOwnRecord true — «🤔 Что дальше?» видна и недоступна с причиной домена «только после завершения потока»',
    async (status) => {
      const screen = await open(world().withRecord(STREAM, status).kit());

      expect(screen.view().data).toMatchObject({
        canChooseNext: false,
        hasOwnRecord: true,
      });
      expect(actionNames(screen)).toContain('chooseNext');
      expect(actionOf(screen, 'chooseNext')?.availability).toEqual({
        kind: 'disabled',
        text: StudentErrors.NOT_COMPLETED.label,
      });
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
        hasOwnRecord: false,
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

    expect(screen.view().data).toMatchObject({ hasOwnRecord: false });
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
      hasOwnRecord: false,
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

describe('карточка потока — «✏️ Описание» и «✏️ Набор»: доступность', () => {
  const LOCKED = StreamErrors.ENROLLMENT_FIELDS_LOCKED.label;
  const availabilities = async (world: StreamsWorld) => {
    const screen = await open(withKeyQuery(world), MENTOR);
    return {
      description: actionOf(screen, 'editDescription')?.availability,
      enrollment: actionOf(screen, 'editEnrollment')?.availability,
    };
  };

  test('без права правки обе кнопки скрыты', async () => {
    const screen = await open(world().kit());

    expect(actionNames(screen)).not.toContain('editDescription');
    expect(actionNames(screen)).not.toContain('editEnrollment');
  });

  test('набор, право есть: обе доступны', async () => {
    expect(await availabilities(editable())).toEqual({
      description: { kind: 'available' },
      enrollment: { kind: 'available' },
    });
  });

  test.each(['active', 'completed'] as const)(
    'статус %s: «Описание» доступно, «Набор» отключена с причиной ENROLLMENT_FIELDS_LOCKED',
    async (status) => {
      const world = editable({
        status,
        isEnrolling: false,
        canEditEnrollment: false,
      });

      expect(await availabilities(world)).toEqual({
        description: { kind: 'available' },
        enrollment: { kind: 'disabled', text: LOCKED },
      });
    },
  );

  test('архив: обе скрыты, хотя право правки у человека есть', async () => {
    const world = editable({
      status: 'archived',
      isEnrolling: false,
      canEditDescription: false,
      canEditEnrollment: false,
      canManage: true,
    });

    const screen = await open(withKeyQuery(world), MENTOR);

    expect(actionNames(screen)).not.toContain('editDescription');
    expect(actionNames(screen)).not.toContain('editEnrollment');
  });

  test('организатор школы: правка есть, управления потоком (запуск, завершение, архив) нет', async () => {
    const world = editable({ canManage: false, canActivate: false });

    const screen = await open(withKeyQuery(world), MENTOR);

    expect(actionNames(screen)).toEqual(
      expect.arrayContaining(['editDescription', 'editEnrollment']),
    );
    expect(actionNames(screen)).not.toContain('activate');
    expect(actionNames(screen)).not.toContain('myStreams');
  });

  test('подписи и подсказки действий: тексты дословно', async () => {
    const screen = await open(withKeyQuery(editable()), MENTOR);

    expect(StreamCardScreenDef.actions.editDescription.label).toBe(
      '✏️ Описание',
    );
    expect(actionOf(screen, 'editDescription')?.hint).toBe(
      'Название, место, описание, цель, результат, правила, аудитория и «Дополнительно»',
    );
    expect(StreamCardScreenDef.actions.editEnrollment.label).toBe('✏️ Набор');
    expect(actionOf(screen, 'editEnrollment')?.hint).toBe(
      'Старт и кодовое слово — до старта потока',
    );
  });
});

describe('карточка потока — формы правки: поля, версия, вызов UC', () => {
  const full = () =>
    withKeyQuery(
      editable({
        goal: 'Цель потока',
        result: 'Результат потока',
        rules: 'Правила потока',
        targetAudience: 'Аудитория потока',
        additional: 'Дополнительно',
        venue: 'ул. Щукина, 5',
        version: 4,
      }).withKeyedStream(1, KEY, {
        canEditDescription: true,
        canEditEnrollment: true,
        goal: 'Цель потока',
        result: 'Результат потока',
        rules: 'Правила потока',
        targetAudience: 'Аудитория потока',
        additional: 'Дополнительно',
        venue: 'ул. Щукина, 5',
        version: 4,
      }),
    );

  test('«Описание»: восемь полей, начальные значения из данных, режим правки с версией', async () => {
    const screen = await open(full(), MENTOR);

    const action = actionOf(screen, 'editDescription');

    expect(action?.editing).toEqual({ version: 4 });
    expect(action?.fields?.map((f) => f.name)).toEqual([
      'title',
      'venue',
      'description',
      'goal',
      'result',
      'rules',
      'targetAudience',
      'additional',
    ]);
    expect(action?.fields).toMatchObject([
      { name: 'title', initial: 'Поток 1' },
      { name: 'venue', initial: 'ул. Щукина, 5' },
      { name: 'description', initial: 'Описание потока 1' },
      { name: 'goal', initial: 'Цель потока' },
      { name: 'result', initial: 'Результат потока' },
      { name: 'rules', initial: 'Правила потока' },
      { name: 'targetAudience', initial: 'Аудитория потока' },
      { name: 'additional', initial: 'Дополнительно' },
    ]);
  });

  test('«Набор»: поля старта и слова, начальные — момент старта строкой ISO и слово, режим правки с версией', async () => {
    const screen = await open(full(), MENTOR);

    const action = actionOf(screen, 'editEnrollment');

    expect(action?.editing).toEqual({ version: 4 });
    expect(action?.fields).toMatchObject([
      { name: 'startDate', initial: new Date(START).toISOString() },
      { name: 'enrollmentKey', initial: KEY },
    ]);
  });

  test('«Набор» у потока без слова: начального слова нет', async () => {
    const screen = await open(withKeyQuery(editable()), MENTOR);

    const field = actionOf(screen, 'editEnrollment')?.fields?.find(
      (f) => f.name === 'enrollmentKey',
    );

    expect(field).toBeDefined();
    expect(field).not.toHaveProperty('initial');
  });

  test('«Описание»: UC editStream получает поток, введённое и версию экрана; остаёмся на карточке', async () => {
    const kit = full();
    kit.ucs.answer(EditStreamUcDef, ok({ changed: true }));
    const screen = await open(kit, MENTOR);

    const outcome = await screen.act({
      action: 'editDescription',
      input: { title: 'Новое название', goal: null },
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'editStream').map((c) => c.input)).toEqual([
      {
        streamId: STREAM,
        title: 'Новое название',
        goal: null,
        expectedVersion: 4,
      },
    ]);
  });

  test('«Набор»: старт из поля уходит числом, слово — как есть, версия экрана', async () => {
    const kit = full();
    kit.ucs.answer(EditStreamUcDef, ok({ changed: true }));
    const screen = await open(kit, MENTOR);

    const outcome = await screen.act({
      action: 'editEnrollment',
      input: {
        startDate: '2099-01-01T14:00:00.000Z',
        enrollmentKey: 'новое-слово',
      },
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    const [call] = callsOf(kit, 'editStream');
    expect(call?.input).toStrictEqual({
      streamId: STREAM,
      startDate: Date.UTC(2099, 0, 1, 14),
      enrollmentKey: 'новое-слово',
      expectedVersion: 4,
    });
  });

  test('«Набор»: слово null — очистка доходит до UC', async () => {
    const kit = full();
    kit.ucs.answer(EditStreamUcDef, ok({ changed: true }));
    const screen = await open(kit, MENTOR);

    await screen.act({
      action: 'editEnrollment',
      input: { startDate: new Date(START).toISOString(), enrollmentKey: null },
      revision: 1,
      trace,
    });

    expect(callsOf(kit, 'editStream')[0]?.input).toMatchObject({
      enrollmentKey: null,
    });
  });

  test('«Набор»: STREAM_START_IN_PAST ложится на поле startDate, перехода нет', async () => {
    const kit = full();
    kit.ucs.answer(EditStreamUcDef, refuse(StreamErrors.START_IN_PAST.make()));
    const screen = await open(kit, MENTOR);

    const outcome = await screen.act({
      action: 'editEnrollment',
      input: { startDate: '2000-01-01T14:00:00.000Z', enrollmentKey: KEY },
      revision: 1,
      trace,
    });

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'STREAM_START_IN_PAST', field: 'startDate' },
    });
  });

  test.each([
    ['ENROLLMENT_FIELDS_LOCKED', StreamErrors.ENROLLMENT_FIELDS_LOCKED.make()],
    ['ARCHIVED_READONLY', StreamErrors.ARCHIVED_READONLY.make()],
  ])(
    'отказ статуса %s (поток ушёл вперёд) перехвачен: карточка перечитана',
    async (_, error) => {
      const kit = full();
      kit.ucs.answer(EditStreamUcDef, refuse(error));
      const screen = await open(kit, MENTOR);

      const outcome = await screen.act({
        action: 'editEnrollment',
        input: { startDate: '2099-01-01T14:00:00.000Z', enrollmentKey: KEY },
        revision: 1,
        trace,
      });

      expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    },
  );
});
