import { describe, expect, test } from 'bun:test';
import {
  type ModuleOutcome,
  StreamErrors,
  StudentErrors,
  type StudentStatus,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { StudentOutcomeScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  GUEST,
  MENTOR,
  MentoringWorld,
  managedStream,
  movedTo,
  refuse,
  STUDENT_NAME,
  STUDENT_RECORD,
  STUDENT_USER,
  streamId,
  streamOf,
  subjectContext,
} from '../mentoring-world.test-kit';

// Код экрана «Итог»: адрес — поток и запись студента. Права — только из ответа
// `getStream` (`canManage`), положение записи — из признаков `StudentView`
// (D-72, DOM-18); экран ничего не считает за домен. Нет прав — все четыре
// действия скрыты, остаётся возврат к студенту, а скрытое не исполняется.
// Зачислен — итоги отключены с причиной из ошибки; выбыл — все действия
// скрыты, итог уже есть — скрыто снятие. Отключённое и скрытое не исполняются:
// правила: границу держит Policy UC, а кнопка не заменяет её. Каждый из трёх
// итогов — один комплект и для постановки, и для смены, с подтверждением:
// студент получит сообщение. Снятие — всегда по решению ментора, с
// подтверждением. После успеха — карточка студентов: на следующем студенте, если адрес его называет, иначе на том же; «К студенту» — всегда на текущем; отказы домена, о которых
// кнопка не знала заранее, перехвачены: тот же адрес перечитан, и экран
// показывает новое положение записи.

const trace = requestTrace('r-act');
const STREAM = streamId(1);

type Outcome = ModuleOutcome;

/** Три итога: действие экрана, итог домена, подпись по словарю модуля. */
const OUTCOMES = [
  ['advanced', 'advanced', '✅ Пройден'],
  ['notAdvanced', 'not_advanced', '🟡 Пройден, но не освоен'],
  ['unfinished', 'unfinished', '❌ Не пройден'],
] as const;

const SET_ACTIONS = OUTCOMES.map(([action]) => action);
const ALL_ACTIONS = [...SET_ACTIONS, 'abandon'] as const;

/** Данные экрана в форме, которую фиксируют тесты (поля, не описанные тестом, не проверяются). */
type Data = {
  streamTitle: string;
  studentName?: string;
  current?: Outcome;
};

/** Мир: поток 1 с правами `canManage`, студент в состоянии `status`, имя из профиля. */
const worldOf = (status: StudentStatus = 'active', canManage = true) =>
  new MentoringWorld()
    .withStream(canManage ? managedStream(1) : streamOf(1))
    .withStudent({ status })
    .withPerson(STUDENT_USER, STUDENT_NAME);

const NEXT_RECORD = '00000000-0000-4000-8000-0000000e0002';

const open = (
  kit: RuntimeKit,
  subject: string = MENTOR,
  nextStudentId?: string,
) =>
  kit.runtime.open(
    StudentOutcomeScreenDef.at({
      streamId: STREAM,
      studentId: STUDENT_RECORD,
      ...(nextStudentId === undefined ? {} : { nextStudentId }),
    }),
    RuntimeKit.options(subjectContext(subject)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const dataOf = (screen: Opened) => screen.view().data as Data;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const actionOf = (screen: Opened, name: string) =>
  screen.view().actions.find((action) => action.name === name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

const act = (screen: Opened, action: string, confirmed?: true) =>
  screen.act({
    action,
    ...(confirmed === undefined ? {} : { confirmed }),
    revision: 1,
    trace,
  });

/** Без следующего студента в адресе возврат — карточка студентов на том же студенте. */
const TO_STUDENTS = movedTo('streamStudents', {
  streamId: STREAM,
  studentId: STUDENT_RECORD,
});

/** Следующий студент назван в адресе: после успеха ментор идёт к нему, итоги ставят подряд. */
const TO_NEXT = movedTo('streamStudents', {
  streamId: STREAM,
  studentId: NEXT_RECORD,
});

describe('итог — данные', () => {
  test('поток, имя студента и итога ещё нет: название из getStream, имя из профиля, «Сейчас» нет', async () => {
    const kit = worldOf('active').kit();

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect(dataOf(screen)).toMatchObject({
      streamTitle: 'Поток 1',
      studentName: STUDENT_NAME,
    });
    expect('current' in dataOf(screen)).toBe(false);
    expect(callsOf(kit, 'getStream').map((call) => call.input)).toEqual([
      { streamId: STREAM },
    ]);
    expect(
      callsOf(kit, 'getStudentProgress').map((call) => call.input),
    ).toEqual([{ studentId: STUDENT_RECORD }]);
  });

  test.each(OUTCOMES)(
    'итог уже поставлен (%s): он же в данных как текущий',
    async (_, outcome) => {
      const screen = await open(worldOf(outcome).kit());

      expect(dataOf(screen).current).toBe(outcome);
    },
  );

  test.each(['enrolled', 'active', 'abandoned'] as const)(
    'запись «%s» — итога нет, заголовок «Итог»',
    async (status) => {
      const screen = await open(worldOf(status).kit());

      expect('current' in dataOf(screen)).toBe(false);
    },
  );

  test('профиля студента нет — имени в данных нет, экран открыт', async () => {
    const world = new MentoringWorld()
      .withStream(managedStream(1))
      .withStudent({ status: 'active' });

    const screen = await open(world.kit());

    expect(screen.view().status).toBe('ready');
    expect('studentName' in dataOf(screen)).toBe(false);
  });

  test('отказ getUsersByIds — имени нет, экран открыт', async () => {
    const kit = worldOf().kit();
    kit.ucs.answer(
      GetUsersByIdsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect('studentName' in dataOf(screen)).toBe(false);
  });

  test('потока нет — экран закрыт отказом «поток не найден»', async () => {
    const world = new MentoringWorld().withStudent({ status: 'active' });

    const screen = await open(world.kit());

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: StreamErrors.NOT_FOUND.code },
    });
  });

  test('записи студента нет — экран закрыт отказом «студент не найден»', async () => {
    const world = new MentoringWorld().withStream(managedStream(1));

    const screen = await open(world.kit());

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: StudentErrors.NOT_FOUND.code },
    });
  });
});

describe('итог — запись чужого потока', () => {
  test('запись другого потока, чем в адресе: «студент не найден», права адресного потока на неё не распространяются', async () => {
    const world = new MentoringWorld()
      .withStream(managedStream(1))
      .withStream(streamOf(2))
      .withStudent({ status: 'active', n: 2 })
      .withPerson(STUDENT_USER, STUDENT_NAME);
    const kit = world.kit();

    const screen = await open(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: StudentErrors.NOT_FOUND.code },
    });
    expect(callsOf(kit, 'getStream')).toEqual([]);
    expect(callsOf(kit, 'getUsersByIds')).toEqual([]);
  });
});

describe('итог — кто видит действия', () => {
  test('есть право управлять потоком: все четыре действия и возврат к студенту', async () => {
    const screen = await open(worldOf().kit());

    expect([...actionNames(screen)].sort()).toEqual(
      [...ALL_ACTIONS, 'toStudent'].sort(),
    );
    for (const name of ALL_ACTIONS) {
      expect(actionOf(screen, name)?.availability).toEqual({
        kind: 'available',
      });
    }
  });

  test('права управления нет (`canManage` потока false): четыре действия скрыты, остаётся «К студенту»; скрытые не исполняются — ни подтверждения, ни команды', async () => {
    const kit = worldOf('active', false).kit();
    const screen = await open(kit, GUEST);

    expect(actionNames(screen)).toEqual(['toStudent']);
    expect(dataOf(screen).studentName).toBe(STUDENT_NAME);
    for (const name of ALL_ACTIONS) {
      expect(await act(screen, name)).toEqual({
        kind: 'unavailable',
        reason: 'disabled',
      });
      expect(await act(screen, name, true)).toEqual({
        kind: 'unavailable',
        reason: 'disabled',
      });
    }
    expect(callsOf(kit, 'completeStudent')).toEqual([]);
    expect(callsOf(kit, 'markAbandoned')).toEqual([]);
  });
});

describe('итог — доступность по положению записи', () => {
  const NOT_COMPLETABLE = StudentErrors.NOT_COMPLETABLE.label;

  const disabled = (text: string) => ({ kind: 'disabled' as const, text });
  const available = { kind: 'available' as const };

  test('учится: три итога и снятие доступны', async () => {
    const screen = await open(worldOf('active').kit());

    for (const name of ALL_ACTIONS) {
      expect(actionOf(screen, name)?.availability).toEqual(available);
    }
  });

  test('зачислен и ещё не начал: итоги отключены с причиной «нельзя завершить», снятие доступно', async () => {
    const screen = await open(worldOf('enrolled').kit());

    for (const name of SET_ACTIONS) {
      expect(actionOf(screen, name)?.availability).toEqual(
        disabled(NOT_COMPLETABLE),
      );
    }
    expect(actionOf(screen, 'abandon')?.availability).toEqual(available);
  });

  test('выбыл: все четыре действия скрыты, остаётся «К студенту»', async () => {
    const screen = await open(worldOf('abandoned').kit());

    expect(actionNames(screen)).toEqual(['toStudent']);
  });

  test.each(OUTCOMES)(
    'итог уже есть (%s): итоги доступны, и текущий тоже — повтор штатный; снятие скрыто',
    async (_, status) => {
      const screen = await open(worldOf(status).kit());

      for (const name of SET_ACTIONS) {
        expect(actionOf(screen, name)?.availability).toEqual(available);
      }
      expect(actionNames(screen)).not.toContain('abandon');
    },
  );

  test('«К студенту» доступно при любом положении записи', async () => {
    for (const status of [
      'enrolled',
      'active',
      'abandoned',
      'advanced',
    ] as const) {
      const screen = await open(worldOf(status).kit());

      expect(actionOf(screen, 'toStudent')?.availability).toEqual(available);
    }
  });

  test.each([
    ['зачислен: итоги отключены', 'enrolled', SET_ACTIONS],
    ['выбыл: все скрыты', 'abandoned', ALL_ACTIONS],
    ['итог есть: снятие скрыто', 'advanced', ['abandon']],
  ] as const)(
    '%s — не исполняются: ни подтверждения, ни команды',
    async (_, status, names) => {
      const kit = worldOf(status).kit();
      const screen = await open(kit);

      for (const name of names) {
        expect(await act(screen, name)).toEqual({
          kind: 'unavailable',
          reason: 'disabled',
        });
        expect(await act(screen, name, true)).toEqual({
          kind: 'unavailable',
          reason: 'disabled',
        });
      }
      expect(callsOf(kit, 'completeStudent')).toEqual([]);
      expect(callsOf(kit, 'markAbandoned')).toEqual([]);
    },
  );
});

describe('итог — постановка и смена итога', () => {
  test.each(OUTCOMES)(
    '%s: сначала подтверждение «студент получит сообщение», команды нет',
    async (action) => {
      const kit = worldOf('active').kit();
      const screen = await open(kit);

      const asked = await act(screen, action);

      expect(asked).toMatchObject({ kind: 'confirm' });
      expect((asked as { description: string }).description).toContain(
        'получит сообщение',
      );
      expect(callsOf(kit, 'completeStudent')).toEqual([]);
    },
  );

  test.each(OUTCOMES)(
    '%s с подтверждением: completeStudent с потоком, записью и итогом %s, переход на карточку студентов',
    async (action, outcome) => {
      const kit = worldOf('active').kit();
      const screen = await open(kit);

      const done = await act(screen, action, true);

      expect(callsOf(kit, 'completeStudent').map((call) => call.input)).toEqual(
        [{ streamId: STREAM, studentId: STUDENT_RECORD, outcome }],
      );
      expect(done).toEqual(TO_STUDENTS);
    },
  );

  test.each(OUTCOMES)(
    'смена итога: у записи с другим итогом комплект тот же — подтверждение и команда с новым итогом (%s)',
    async (action, outcome) => {
      const previous: Outcome =
        outcome === 'advanced' ? 'not_advanced' : 'advanced';
      const kit = worldOf(previous).kit();
      const screen = await open(kit);

      const asked = await act(screen, action);
      const done = await act(screen, action, true);

      expect(asked).toMatchObject({ kind: 'confirm' });
      expect(callsOf(kit, 'completeStudent').map((call) => call.input)).toEqual(
        [{ streamId: STREAM, studentId: STUDENT_RECORD, outcome }],
      );
      expect(done).toEqual(TO_STUDENTS);
    },
  );

  test.each(OUTCOMES)(
    'повтор текущего итога (%s) — тот же путь: подтверждение и команда, отказа экрана нет',
    async (action, outcome) => {
      const kit = worldOf(outcome).kit();
      const screen = await open(kit);

      const asked = await act(screen, action);
      const done = await act(screen, action, true);

      expect(asked).toMatchObject({ kind: 'confirm' });
      expect(callsOf(kit, 'completeStudent')).toHaveLength(1);
      expect(done).toEqual(TO_STUDENTS);
    },
  );
});

describe('итог — снятие с учёбы', () => {
  test('сначала подтверждение: студент будет исключён из группы студентов и получит сообщение; команды нет', async () => {
    const kit = worldOf('active').kit();
    const screen = await open(kit);

    const asked = await act(screen, 'abandon');

    expect(asked).toMatchObject({
      kind: 'confirm',
      description:
        'Студент будет исключён из группы студентов и получит сообщение.',
    });
    expect(callsOf(kit, 'markAbandoned')).toEqual([]);
  });

  test('с подтверждением — markAbandoned с причиной by_mentor, переход на карточку студентов', async () => {
    const kit = worldOf('active').kit();
    const screen = await open(kit);

    const done = await act(screen, 'abandon', true);

    expect(callsOf(kit, 'markAbandoned').map((call) => call.input)).toEqual([
      { streamId: STREAM, studentId: STUDENT_RECORD, cause: 'by_mentor' },
    ]);
    expect(done).toEqual(TO_STUDENTS);
  });

  test('зачисленного, ещё не начавшего, снять можно', async () => {
    const kit = worldOf('enrolled').kit();
    const screen = await open(kit);

    const done = await act(screen, 'abandon', true);

    expect(callsOf(kit, 'markAbandoned')).toHaveLength(1);
    expect(done).toEqual(TO_STUDENTS);
  });
});

describe('итог — отказы домена', () => {
  test('NOT_COMPLETABLE: адрес перечитан, запись теперь закрыта — все четыре действия скрыты', async () => {
    const kit = worldOf('active')
      .withCompleteRefusal(StudentErrors.NOT_COMPLETABLE.make())
      .kit();
    const screen = await open(kit);

    const outcome = await act(screen, 'advanced', true);

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'getStudentProgress')).toHaveLength(2);
    expect(actionNames(screen)).toEqual(['toStudent']);
  });

  test('NOT_COMPLETABLE при названном следующем студенте: перечитан тот же адрес вместе с nextStudentId — экран остаётся, а не уходит на карточку', async () => {
    const kit = worldOf('active')
      .withCompleteRefusal(StudentErrors.NOT_COMPLETABLE.make())
      .kit();
    const screen = await open(kit, MENTOR, NEXT_RECORD);

    const outcome = await act(screen, 'advanced', true);

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
  });

  test('NOT_STUDYING: адрес перечитан, снятие скрыто', async () => {
    const kit = worldOf('active')
      .withAbandonRefusal(StudentErrors.NOT_STUDYING.make())
      .kit();
    const screen = await open(kit);

    const outcome = await act(screen, 'abandon', true);

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'getStudentProgress')).toHaveLength(2);
    expect(actionNames(screen)).not.toContain('abandon');
  });

  test.each([
    ['итога', 'advanced'],
    ['снятия', 'abandon'],
  ] as const)(
    'NOT_FOUND при команде %s (чужая запись): отказ перехвачен, адрес перечитан — экран закрыт отказом «студент не найден»',
    async (_, action) => {
      const kit = worldOf('active')
        .withCompleteRefusal(StudentErrors.NOT_FOUND.make())
        .withAbandonRefusal(StudentErrors.NOT_FOUND.make())
        .kit();
      const screen = await open(kit);

      const outcome = await act(screen, action, true);

      expect(outcome).not.toMatchObject({ kind: 'moved' });
      expect(callsOf(kit, 'getStudentProgress')).toHaveLength(2);
      expect(screen.view()).toMatchObject({
        status: 'refused',
        refusal: { code: StudentErrors.NOT_FOUND.code },
      });
    },
  );

  test('отказ политики (ACCESS_DENIED) не перехвачен: исход отказа, перехода и перечитывания нет — «скрыто» политику не заменяет', async () => {
    const kit = worldOf('active')
      .withCompleteRefusal(
        CoreErrors.ACCESS_DENIED.make({
          rule: 'canComplete',
          denyMessage: 'Только ментор потока',
        }),
      )
      .kit();
    const screen = await open(kit);

    const outcome = await act(screen, 'advanced', true);

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'ACCESS_DENIED', caught: false },
    });
    expect(callsOf(kit, 'getStudentProgress')).toHaveLength(1);
  });

  test('отказ политики при снятии не перехвачен', async () => {
    const kit = worldOf('active')
      .withAbandonRefusal(
        CoreErrors.ACCESS_DENIED.make({
          rule: 'canMarkAbandoned',
          denyMessage: 'Только ментор потока',
        }),
      )
      .kit();
    const screen = await open(kit);

    const outcome = await act(screen, 'abandon', true);

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'ACCESS_DENIED', caught: false },
    });
  });
});

describe('итог — переход после успеха к следующему студенту', () => {
  test.each([
    ['advanced', 'итога'],
    ['abandon', 'снятия'],
  ] as const)(
    '%s: после успеха %s при nextStudentId в адресе — карточка следующего студента',
    async (action) => {
      const screen = await open(worldOf('active').kit(), MENTOR, NEXT_RECORD);

      const done = await act(screen, action, true);

      expect(done).toEqual(TO_NEXT);
    },
  );

  test('«⬅️ К студенту» остаётся на текущем, даже если следующий назван: ментор передумал', async () => {
    const screen = await open(worldOf('active').kit(), MENTOR, NEXT_RECORD);

    const outcome = await act(screen, 'toStudent');

    expect(outcome).toEqual(TO_STUDENTS);
  });
});

describe('итог — возврат', () => {
  test('«⬅️ К студенту» — карточка студентов на этой записи, без вызова команд', async () => {
    const kit = worldOf('active').kit();
    const screen = await open(kit);

    const outcome = await act(screen, 'toStudent');

    expect(outcome).toEqual(TO_STUDENTS);
    expect(callsOf(kit, 'completeStudent')).toEqual([]);
    expect(callsOf(kit, 'markAbandoned')).toEqual([]);
  });
});
