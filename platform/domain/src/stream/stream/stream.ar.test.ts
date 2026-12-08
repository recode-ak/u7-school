import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import { type CreateStream, StreamAr } from './stream.ar';
import { StreamEvents } from './stream.events';
import {
  MENTOR,
  MODULE,
  SCHOOL,
  START,
  STEP_1,
  STEP_2,
  STREAM,
  snapshot,
  stored,
  T0,
  T1,
} from './stream.fixture';
import type { StreamState } from './stream.state';

const NEW_STEP = '99999999-9999-4999-8999-999999999990';
/** Срок удаления темы: готовый момент, его считает UC. */
const REMOVE_AT = Date.UTC(2026, 5, 8, 19);

const restore = (
  status: StreamState['status'],
  extra: Partial<StreamState> = {},
) => StreamAr.restore(stored(status, extra));

const input = {
  uuid: STREAM,
  schoolId: SCHOOL,
  title: 'Поток JS-1',
  description: 'Основной поток курса JavaScript',
  mentorId: MENTOR,
  moduleId: MODULE,
  startDate: START,
  contentSnapshot: snapshot,
};

describe('StreamAr.create', () => {
  it('новый поток в статусе enrollment: поля input, createdAt = updatedAt = at, version 0', () => {
    const ar = expectOk(StreamAr.create(input, T0));
    expect(ar.snapshot()).toEqual({
      ...input,
      status: 'enrollment',
      createdAt: T0,
      updatedAt: T0,
      version: 0,
    });
  });

  it('необязательные поля копируются', () => {
    const optional = {
      goal: 'Цель обучения',
      result: 'Результат обучения',
      rules: 'Правила прохождения',
      additional: 'Дополнительные материалы',
      targetAudience: 'Целевая аудитория',
      enrollmentKey: 'секретное-слово',
    };
    const state = expectOk(
      StreamAr.create({ ...input, ...optional }, T0),
    ).snapshot();
    expect(state).toMatchObject(optional);
  });
});

// Тема, завершение и их следы ставят только переходы Ar: вход создания их не
// принимает (тип `CreateStream`). Проверка — компилятором: лишнее
// поле — ошибка, а `@ts-expect-error` без ошибки сам краснеет в `tsc`.
describe('StreamAr.create — поля темы не принимает', () => {
  it('completedAt, topic и topicRemovedAt во входе — ошибка типа', () => {
    // @ts-expect-error — момент завершения ставит переход complete
    const completed: CreateStream = { ...input, completedAt: T0 };
    // @ts-expect-error — тему привязывает только attachTopic
    const topic: CreateStream = { ...input, topic: { handle: 'h' } };
    // @ts-expect-error — удаление темы фиксирует только markTopicRemoved
    const removed: CreateStream = { ...input, topicRemovedAt: T0 };

    expect([completed, topic, removed]).toHaveLength(3);
  });
});

describe('StreamAr.activate', () => {
  it('enrollment → active, updatedAt и version обновлены', () => {
    const ar = restore('enrollment');
    expectOk(ar.activate(T1));
    expect(ar.snapshot()).toEqual({
      ...stored('active'),
      updatedAt: T1,
      version: 1,
    });
  });

  it.each(['active', 'completed', 'archived'] as const)(
    'из %s — STREAM_NOT_ENROLLING, state не меняется',
    (status) => {
      const ar = restore(status);
      const error = expectErr(ar.activate(T1), 'STREAM_NOT_ENROLLING');
      expect(error.kind).toBe('conflict');
      expect(ar.snapshot()).toEqual(stored(status));
    },
  );
});

describe('StreamAr.complete', () => {
  it('active → completed: completedAt = at, version растёт, событие completed — только streamId', () => {
    const ar = restore('active');
    expectOk(ar.complete(T1, REMOVE_AT));
    expect(ar.snapshot()).toEqual({
      ...stored('completed', { completedAt: T1 }),
      updatedAt: T1,
      version: 1,
    });
    expect(ar.pullEvents()).toEqual([
      StreamEvents.completed.make({ streamId: STREAM }),
    ]);
  });

  it.each(['enrollment', 'completed', 'archived'] as const)(
    'из %s — STREAM_NOT_ACTIVE',
    (status) => {
      const ar = restore(status);
      expect(
        expectErr(ar.complete(T1, REMOVE_AT), 'STREAM_NOT_ACTIVE').kind,
      ).toBe('conflict');
      expect(ar.snapshot()).toEqual(stored(status));
      expect(ar.pullEvents()).toEqual([]);
    },
  );
});

describe('StreamAr.archive', () => {
  it('completed → archived', () => {
    const ar = restore('completed');
    expectOk(ar.archive(T1));
    expect(ar.snapshot().status).toBe('archived');
  });

  it.each(['enrollment', 'active'] as const)(
    'из %s — STREAM_NOT_COMPLETED',
    (status) => {
      expectErr(restore(status).archive(T1), 'STREAM_NOT_COMPLETED');
    },
  );

  it('из archived — STREAM_ALREADY_ARCHIVED', () => {
    expectErr(restore('archived').archive(T1), 'STREAM_ALREADY_ARCHIVED');
  });
});

describe('StreamAr — вопросы', () => {
  it('firstStepId: первый шаг первого урока со шагами', () => {
    expect(restore('active').firstStepId()).toBe(STEP_1);
  });

  it('firstStepId: пустые уроки пропускаются', () => {
    const [project] = snapshot;
    const ar = restore('active', {
      contentSnapshot: [
        {
          ...project!,
          lessons: [
            {
              lessonId: '55555555-5555-4555-8555-555555555555',
              lessonTitle: 'Пустой',
              stepIds: [],
            },
            ...project!.lessons,
          ],
        },
      ],
    });
    expect(ar.firstStepId()).toBe(STEP_1);
  });

  it('firstStepId: пустой снимок или уроки без шагов — undefined', () => {
    expect(
      restore('active', { contentSnapshot: [] }).firstStepId(),
    ).toBeUndefined();
    const [project] = snapshot;
    const noSteps = restore('active', {
      contentSnapshot: [
        {
          ...project!,
          lessons: [
            {
              lessonId: '55555555-5555-4555-8555-555555555555',
              lessonTitle: 'Пустой',
              stepIds: [],
            },
          ],
        },
      ],
    });
    expect(noSteps.firstStepId()).toBeUndefined();
  });
});

describe('StreamAr.view (D-60, С1)', () => {
  it.each([
    { title: 'ключ задан', extra: { enrollmentKey: 'секрет' }, requires: true },
    { title: 'ключа нет', extra: {}, requires: false },
  ])(
    '$title — requiresEnrollmentKey = $requires, в виде ключа нет',
    ({ extra, requires }) => {
      const view = restore('enrollment', extra).view();
      expect('enrollmentKey' in view).toBe(false);
      expect(view.requiresEnrollmentKey).toBe(requires);
    },
  );

  it('момент смены слова наружу не отдаётся: это внутренняя граница счёта попыток', () => {
    const view = restore('enrollment', {
      enrollmentKey: 'секрет',
      enrollmentKeyChangedAt: T0,
    }).view();

    expect('enrollmentKeyChangedAt' in view).toBe(false);
  });
});

describe('StreamAr.canSyncContent (F-80)', () => {
  it.each([
    ['enrollment', true],
    ['active', true],
    ['completed', false],
    ['archived', false],
  ] as const)('%s: %s', (status, expected) => {
    expect(restore(status).canSyncContent()).toBe(expected);
  });
});

describe('StreamAr.replaceContent (F-80)', () => {
  const next = [
    {
      ...snapshot[0],
      lessons: [
        { ...snapshot[0]?.lessons[0], stepIds: [STEP_2, STEP_1, NEW_STEP] },
      ],
    },
  ] as typeof snapshot;

  it.each(['enrollment', 'active'] as const)(
    'из %s: пишет снимок, version растёт, событие contentSynced со счётчиками',
    (status) => {
      const ar = restore(status);
      expect(expectOk(ar.replaceContent(next, T1))).toBe('replaced');
      expect(ar.snapshot()).toEqual({
        ...stored(status, { contentSnapshot: next }),
        updatedAt: T1,
        version: 1,
      });
      expect(ar.pullEvents()).toEqual([
        StreamEvents.contentSynced.make({
          streamId: STREAM,
          moduleId: MODULE,
          stepsBefore: 2,
          stepsAfter: 3,
        }),
      ]);
    },
  );

  it('идентичный снимок (по значению) — unchanged, без события и version', () => {
    const ar = restore('active');
    expect(expectOk(ar.replaceContent(structuredClone(snapshot), T1))).toBe(
      'unchanged',
    );
    expect(ar.snapshot()).toEqual(stored('active'));
    expect(ar.pullEvents()).toEqual([]);
  });

  it('счётчики шагов — уникальные stepId (дубликат — первое вхождение)', () => {
    const doubled = [
      {
        ...snapshot[0],
        lessons: [
          {
            ...snapshot[0]?.lessons[0],
            stepIds: [STEP_1, STEP_2, STEP_1, NEW_STEP],
          },
        ],
      },
    ] as typeof snapshot;
    const ar = restore('active');
    expectOk(ar.replaceContent(doubled, T1));
    expect(ar.pullEvents()).toEqual([
      StreamEvents.contentSynced.make({
        streamId: STREAM,
        moduleId: MODULE,
        stepsBefore: 2,
        stepsAfter: 3,
      }),
    ]);
  });

  it('статус и остальные поля не меняются', () => {
    const ar = restore('active');
    expectOk(ar.replaceContent(next, T1));
    expect(ar.snapshot().status).toBe('active');
    expect(ar.snapshot().title).toBe(stored('active').title);
  });

  it.each(['completed', 'archived'] as const)(
    'из %s — STREAM_CONTENT_NOT_SYNCABLE (conflict), state и события не меняются',
    (status) => {
      const ar = restore(status);
      const error = expectErr(
        ar.replaceContent(next, T1),
        'STREAM_CONTENT_NOT_SYNCABLE',
      );
      expect(error.kind).toBe('conflict');
      expect(ar.snapshot()).toEqual(stored(status));
      expect(ar.pullEvents()).toEqual([]);
    },
  );
});

describe('StreamAr.edit — набор: меняется всё', () => {
  const NEW_START = Date.UTC(2099, 0, 1);

  it('название: changed, version и updatedAt растут, остальное нетронуто', () => {
    const ar = restore('enrollment');

    expect(expectOk(ar.edit({ title: 'Поток JS-2' }, T1))).toBe('changed');

    expect(ar.snapshot()).toEqual({
      ...stored('enrollment'),
      title: 'Поток JS-2',
      updatedAt: T1,
      version: 1,
    });
  });

  it('все поля сразу: семь текстов, день старта и слово', () => {
    const ar = restore('enrollment');
    const change = {
      title: 'Новое название',
      description: 'Новое описание',
      goal: 'Цель',
      result: 'Результат',
      rules: 'Правила',
      targetAudience: 'Аудитория',
      additional: 'Дополнительно',
      startDate: NEW_START,
      enrollmentKey: 'зимний-набор',
    };

    expect(expectOk(ar.edit(change, T1))).toBe('changed');

    expect(ar.snapshot()).toEqual({
      ...stored('enrollment'),
      ...change,
      enrollmentKeyChangedAt: T1,
      updatedAt: T1,
      version: 1,
    });
  });

  it('правка не публикует событий: потребителя нет', () => {
    const ar = restore('enrollment');

    expectOk(ar.edit({ title: 'Поток JS-2' }, T1));

    expect(ar.pullEvents()).toEqual([]);
  });

  it('те же значения — unchanged: состояние, version и updatedAt прежние', () => {
    const ar = restore('enrollment', { goal: 'Цель', enrollmentKey: 'слово' });

    const res = ar.edit(
      {
        title: 'Поток JS-1',
        description: 'Основной поток курса JavaScript',
        goal: 'Цель',
        startDate: START,
        enrollmentKey: 'слово',
      },
      T1,
    );

    expect(expectOk(res)).toBe('unchanged');
    expect(ar.snapshot()).toEqual(
      stored('enrollment', { goal: 'Цель', enrollmentKey: 'слово' }),
    );
    expect(ar.pullEvents()).toEqual([]);
  });

  it('пустая правка — unchanged', () => {
    const ar = restore('enrollment');

    expect(expectOk(ar.edit({}, T1))).toBe('unchanged');
    expect(ar.snapshot().version).toBe(0);
  });

  it.each([
    'goal',
    'result',
    'rules',
    'targetAudience',
    'additional',
    'enrollmentKey',
  ] as const)(
    'null очищает необязательное поле %s: ключа в состоянии нет',
    (field) => {
      const ar = restore('enrollment', { [field]: 'было' });

      expect(expectOk(ar.edit({ [field]: null }, T1))).toBe('changed');

      expect(field in ar.snapshot()).toBe(false);
      expect(ar.snapshot()).toMatchObject({ updatedAt: T1, version: 1 });
    },
  );

  it('null у поля, которого нет, — unchanged', () => {
    const ar = restore('enrollment');

    expect(expectOk(ar.edit({ goal: null, enrollmentKey: null }, T1))).toBe(
      'unchanged',
    );
    expect(ar.snapshot().version).toBe(0);
  });

  it('очистка слова не трогает остальные необязательные поля', () => {
    const ar = restore('enrollment', { goal: 'Цель', enrollmentKey: 'слово' });

    expectOk(ar.edit({ enrollmentKey: null }, T1));

    expect(ar.snapshot()).toMatchObject({ goal: 'Цель' });
    expect('enrollmentKey' in ar.snapshot()).toBe(false);
  });

  it('слово после правки принимает только новое (acceptsEnrollmentKey)', () => {
    const ar = restore('enrollment', { enrollmentKey: 'старое' });

    expectOk(ar.edit({ enrollmentKey: 'новое' }, T1));

    expect(ar.acceptsEnrollmentKey('новое')).toBe(true);
    expect(ar.acceptsEnrollmentKey('старое')).toBe(false);
  });
});

// Момент смены слова — граница для счёта неверных попыток: неудачи
// раньше него не считаются. Ставит правка поля слова — установка, замена и
// снятие; наружу через `view()` не отдаётся (см. `StreamAr.view`).
describe('StreamAr.edit — момент смены слова (enrollmentKeyChangedAt)', () => {
  it('у потока без слова момента нет', () => {
    expect(restore('enrollment').enrollmentKeyChangedAt()).toBeUndefined();
  });

  it('установка слова ставит момент правки', () => {
    const ar = restore('enrollment');

    expectOk(ar.edit({ enrollmentKey: 'новое' }, T1));

    expect(ar.enrollmentKeyChangedAt()).toBe(T1);
    expect(ar.snapshot().enrollmentKeyChangedAt).toBe(T1);
  });

  it('замена слова сдвигает момент', () => {
    const ar = restore('enrollment', {
      enrollmentKey: 'старое',
      enrollmentKeyChangedAt: T0,
    });

    expectOk(ar.edit({ enrollmentKey: 'новое' }, T1));

    expect(ar.enrollmentKeyChangedAt()).toBe(T1);
  });

  it('снятие слова тоже ставит момент: неудачи с прежним словом не считаются', () => {
    const ar = restore('enrollment', { enrollmentKey: 'слово' });

    expectOk(ar.edit({ enrollmentKey: null }, T1));

    expect(ar.enrollmentKeyChangedAt()).toBe(T1);
    expect('enrollmentKey' in ar.snapshot()).toBe(false);
  });

  it('то же слово (unchanged) момент не трогает', () => {
    const ar = restore('enrollment', {
      enrollmentKey: 'слово',
      enrollmentKeyChangedAt: T0,
    });

    expect(expectOk(ar.edit({ enrollmentKey: 'слово' }, T1))).toBe('unchanged');

    expect(ar.enrollmentKeyChangedAt()).toBe(T0);
  });

  it('правка других полей момент не ставит и не сдвигает', () => {
    const fresh = restore('enrollment', { enrollmentKey: 'слово' });
    const dated = restore('enrollment', {
      enrollmentKey: 'слово',
      enrollmentKeyChangedAt: T0,
    });

    expectOk(fresh.edit({ goal: 'Цель', title: 'Другое' }, T1));
    expectOk(dated.edit({ goal: 'Цель', title: 'Другое' }, T1));

    expect(fresh.enrollmentKeyChangedAt()).toBeUndefined();
    expect('enrollmentKeyChangedAt' in fresh.snapshot()).toBe(false);
    expect(dated.enrollmentKeyChangedAt()).toBe(T0);
  });

  it('очистка слова, которого нет, — unchanged, момента нет', () => {
    const ar = restore('enrollment');

    expect(expectOk(ar.edit({ enrollmentKey: null }, T1))).toBe('unchanged');

    expect(ar.enrollmentKeyChangedAt()).toBeUndefined();
  });

  it('active: смена слова ставит момент правки', () => {
    const ar = restore('active', {
      enrollmentKey: 'старое',
      enrollmentKeyChangedAt: T0,
    });

    expectOk(ar.edit({ enrollmentKey: 'новое' }, T1));

    expect(ar.enrollmentKeyChangedAt()).toBe(T1);
  });

  it('active: снятие слова ставит момент правки', () => {
    const ar = restore('active', { enrollmentKey: 'слово' });

    expectOk(ar.edit({ enrollmentKey: null }, T1));

    expect(ar.enrollmentKeyChangedAt()).toBe(T1);
  });

  it('active: то же слово момент не трогает', () => {
    const ar = restore('active', {
      enrollmentKey: 'слово',
      enrollmentKeyChangedAt: T0,
    });

    expectOk(ar.edit({ enrollmentKey: 'слово' }, T1));

    expect(ar.enrollmentKeyChangedAt()).toBe(T0);
  });

  it('completed: отказ по слову момент не ставит', () => {
    const ar = restore('completed', { enrollmentKey: 'слово' });

    expectErr(
      ar.edit({ enrollmentKey: 'новое' }, T1),
      'STREAM_ENROLLMENT_KEY_CLOSED',
    );
    expectErr(
      ar.edit({ enrollmentKey: null }, T1),
      'STREAM_ENROLLMENT_KEY_CLOSED',
    );

    expect(ar.enrollmentKeyChangedAt()).toBeUndefined();
  });

  it('запись без поля (старые данные) читается: момента нет, без миграции (D-36)', () => {
    const record = stored('enrollment', { enrollmentKey: 'слово' });

    expect('enrollmentKeyChangedAt' in record).toBe(false);
    expect(StreamAr.restore(record).enrollmentKeyChangedAt()).toBeUndefined();
  });
});

// Кодовое слово сверяется строго, символ в символ: правило `enrollmentKeyAccepted`
// уехало сюда (TST-08) — неверное слово больше не отказ, а исход `wrong_key`
// записи попыток (`enroll-student.uc.test.ts`).
describe('StreamAr.acceptsEnrollmentKey', () => {
  it('у потока нет слова — принято любое, в том числе без слова', () => {
    const ar = restore('enrollment');

    expect(ar.acceptsEnrollmentKey()).toBe(true);
    expect(ar.acceptsEnrollmentKey('любое')).toBe(true);
  });

  it('слово совпало — принято', () => {
    expect(
      restore('enrollment', { enrollmentKey: 'секрет' }).acceptsEnrollmentKey(
        'секрет',
      ),
    ).toBe(true);
  });

  it.each([
    ['слово не введено', undefined],
    ['пустая строка', ''],
    ['другой регистр', 'Секрет'],
    ['пробел в конце', 'секрет '],
    ['пробел в начале', ' секрет'],
    ['другое слово', 'пароль'],
  ])('слово задано, %s — не принято', (_, entered) => {
    expect(
      restore('enrollment', { enrollmentKey: 'секрет' }).acceptsEnrollmentKey(
        entered,
      ),
    ).toBe(false);
  });
});

describe('StreamAr.edit — инвариант «статус × поле»', () => {
  const NEW_START = Date.UTC(2099, 0, 1);
  const DATE = ['дата старта', { startDate: NEW_START }] as const;
  const KEY_FIELDS = [
    ['кодовое слово', { enrollmentKey: 'новое-слово' }],
    ['очистка слова', { enrollmentKey: null }],
  ] as const;
  const TEXT_FIELDS = [
    ['название', { title: 'Другое' }],
    ['описание', { description: 'Другое описание' }],
    ['цель', { goal: 'Цель' }],
    ['аудитория', { targetAudience: 'Аудитория' }],
    ['место', { venue: 'ул. Щукина, 5' }],
  ] as const;

  /** Общее для идущих статусов: тексты, прежние значения, замок даты. */
  describe.each(['active', 'completed'] as const)('статус %s', (status) => {
    const withKey = () => restore(status, { enrollmentKey: 'слово' });

    it.each(TEXT_FIELDS)('%s — можно', (_, change) => {
      const ar = withKey();

      expect(expectOk(ar.edit(change, T1))).toBe('changed');
      expect(ar.snapshot()).toMatchObject({ ...change, version: 1 });
    });

    it('дата старта — STREAM_ENROLLMENT_FIELDS_LOCKED (conflict), состояние не меняется', () => {
      const ar = withKey();

      const error = expectErr(
        ar.edit({ startDate: NEW_START }, T1),
        'STREAM_ENROLLMENT_FIELDS_LOCKED',
      );

      expect(error.kind).toBe('conflict');
      expect(ar.snapshot()).toEqual(stored(status, { enrollmentKey: 'слово' }));
    });

    it('те же дата и слово (форма шлёт всё) — не изменённое поле, отказа нет', () => {
      const ar = withKey();

      const res = ar.edit({ startDate: START, enrollmentKey: 'слово' }, T1);

      expect(expectOk(res)).toBe('unchanged');
    });

    it('текст вместе с прежними датой и словом — changed, дата и слово прежние', () => {
      const ar = withKey();

      const res = ar.edit(
        { title: 'Другое', startDate: START, enrollmentKey: 'слово' },
        T1,
      );

      expect(expectOk(res)).toBe('changed');
      expect(ar.snapshot()).toEqual({
        ...stored(status, { enrollmentKey: 'слово' }),
        title: 'Другое',
        updatedAt: T1,
        version: 1,
      });
    });

    it('текст вместе с новой датой — отказ целиком, текст не записан', () => {
      const ar = withKey();

      expectErr(
        ar.edit({ title: 'Другое', startDate: NEW_START }, T1),
        'STREAM_ENROLLMENT_FIELDS_LOCKED',
      );

      expect(ar.snapshot().title).toBe('Поток JS-1');
      expect(ar.snapshot().version).toBe(0);
    });
  });

  describe('статус active — слово правится, дата заперта', () => {
    it('смена слова — changed, слово новое', () => {
      const ar = restore('active', { enrollmentKey: 'слово' });

      expect(expectOk(ar.edit({ enrollmentKey: 'новое-слово' }, T1))).toBe(
        'changed',
      );
      expect(ar.snapshot()).toMatchObject({
        enrollmentKey: 'новое-слово',
        version: 1,
      });
    });

    it('очистка слова — changed, ключа нет в snapshot', () => {
      const ar = restore('active', { enrollmentKey: 'слово' });

      expect(expectOk(ar.edit({ enrollmentKey: null }, T1))).toBe('changed');
      expect('enrollmentKey' in ar.snapshot()).toBe(false);
    });

    it('текст вместе со сменой слова — оба записаны', () => {
      const ar = restore('active', { enrollmentKey: 'слово' });

      expectOk(ar.edit({ title: 'Другое', enrollmentKey: 'новое' }, T1));

      expect(ar.snapshot()).toMatchObject({
        title: 'Другое',
        enrollmentKey: 'новое',
      });
    });

    it('слово вместе с новой датой — отказ по дате целиком, слово не записано', () => {
      const ar = restore('active', { enrollmentKey: 'слово' });

      expectErr(
        ar.edit({ enrollmentKey: 'новое', startDate: NEW_START }, T1),
        'STREAM_ENROLLMENT_FIELDS_LOCKED',
      );

      expect(ar.snapshot()).toEqual(
        stored('active', { enrollmentKey: 'слово' }),
      );
    });
  });

  describe('статус completed — слово закрыто', () => {
    it.each(KEY_FIELDS)(
      '%s — STREAM_ENROLLMENT_KEY_CLOSED (conflict), состояние не меняется',
      (_, change) => {
        const ar = restore('completed', { enrollmentKey: 'слово' });

        const error = expectErr(
          ar.edit(change, T1),
          'STREAM_ENROLLMENT_KEY_CLOSED',
        );

        expect(error.kind).toBe('conflict');
        expect(ar.snapshot()).toEqual(
          stored('completed', { enrollmentKey: 'слово' }),
        );
      },
    );

    it('текст вместе со сменой слова — отказ целиком, текст не записан', () => {
      const ar = restore('completed', { enrollmentKey: 'слово' });

      expectErr(
        ar.edit({ title: 'Другое', enrollmentKey: 'новое' }, T1),
        'STREAM_ENROLLMENT_KEY_CLOSED',
      );

      expect(ar.snapshot().title).toBe('Поток JS-1');
    });
  });

  it('место: null после старта убирает ключ — место переехало в «не указано»', () => {
    const ar = restore('active', { venue: 'ул. Щукина, 5' });

    expect(expectOk(ar.edit({ venue: null }, T1))).toBe('changed');
    expect('venue' in ar.snapshot()).toBe(false);
  });

  describe('статус archived — не меняется ничего', () => {
    it('ничего не прислано — unchanged: незачем отказывать пустой правке', () => {
      const ar = restore('archived', { enrollmentKey: 'слово' });

      expect(expectOk(ar.edit({}, T1))).toBe('unchanged');
      expect(ar.snapshot()).toEqual(
        stored('archived', { enrollmentKey: 'слово' }),
      );
    });

    it.each([...TEXT_FIELDS, DATE, ...KEY_FIELDS])(
      '%s — STREAM_ARCHIVED_READONLY (conflict), состояние не меняется',
      (_, change) => {
        const ar = restore('archived', { enrollmentKey: 'слово' });

        const error = expectErr(
          ar.edit(change, T1),
          'STREAM_ARCHIVED_READONLY',
        );

        expect(error.kind).toBe('conflict');
        expect(ar.snapshot()).toEqual(
          stored('archived', { enrollmentKey: 'слово' }),
        );
      },
    );

    it('прежнее слово — тоже ARCHIVED_READONLY (решение 4)', () => {
      const ar = restore('archived', { enrollmentKey: 'слово' });

      expectErr(
        ar.edit({ enrollmentKey: 'слово' }, T1),
        'STREAM_ARCHIVED_READONLY',
      );
    });
  });
});

describe('StreamAr.enrollmentKeyView (данные выхода query слова)', () => {
  it('слово задано — отдаётся', () => {
    const ar = restore('enrollment', { enrollmentKey: 'зимний-набор' });

    expect(ar.enrollmentKeyView()).toEqual({ enrollmentKey: 'зимний-набор' });
  });

  it('слова нет — пустой ответ без ключа', () => {
    const view = restore('enrollment').enrollmentKeyView();

    expect(view).toEqual({});
    expect('enrollmentKey' in view).toBe(false);
  });
});
