import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import { EditStreamUc } from './edit-stream.uc';
import {
  admin,
  anonymous,
  FUTURE_DAY,
  FUTURE_START,
  makeEnv,
  mentor,
  organizer,
  otherMentor,
  REQ,
  START,
  STREAM,
  state,
  student,
  T0,
} from './stream-uc.fixture';

// Правка потока (Ф2): один UC, все поля необязательные («не прислано =
// не менять», `null` очищает необязательный текст и слово), `expectedVersion`.
// Инвариант бьёт только по изменённому полю: набор — всё (+ «не в прошлом» на
// изменённый день), идёт и завершён — тексты, архив — ничего. День школы
// сравнивается по дню, а не по моменту: старый поток со временем правится без
// падения. Зона — Asia/Oral (UTC+5), `T0` — 15:00 местного 01.06.2026.

let env: ReturnType<typeof makeEnv>;
const uc = () => new EditStreamUc(env.deps, StreamModuleDef);
const base = { streamId: STREAM };

beforeEach(() => {
  env = makeEnv();
});

const savedState = () => env.streams.restoredOrThrow(STREAM).snapshot();
const nothingWritten = () => {
  expect(env.streams.saved).toEqual([]);
  expect(env.ctx.published).toEqual([]);
};

describe('EditStreamUc — права и поиск', () => {
  beforeEach(() => env.streams.seed(state('enrollment')));

  it.each([
    ['ментор потока', mentor],
    ['организатор школы', organizer],
    ['админ', admin],
  ] as const)('%s правит название', async (_, caller) => {
    const res = await uc().handle({ ...base, title: 'Другое' }, caller, REQ);

    expect(expectOk(res)).toEqual({ changed: true });
    expect(savedState().title).toBe('Другое');
  });

  it.each([
    ['чужой ментор', otherMentor],
    ['студент', student],
  ] as const)('%s — ACCESS_DENIED, ничего не записано', async (_, caller) => {
    const res = await uc().handle({ ...base, title: 'Другое' }, caller, REQ);

    expectErr(res, 'ACCESS_DENIED');
    nothingWritten();
  });

  it('гость не допущен (callers: user) — UNAUTHORIZED', async () => {
    const res = await uc().handle(
      { ...base, title: 'Другое' },
      anonymous as never,
      REQ,
    );

    expectErr(res, 'UNAUTHORIZED');
    nothingWritten();
  });

  it('потока нет — STREAM_NOT_FOUND { streamId }', async () => {
    const other = '99999999-9999-4999-8999-999999999999';

    const res = await uc().handle(
      { streamId: other, title: 'Другое' },
      mentor,
      REQ,
    );

    const error = expectErr(res, 'STREAM_NOT_FOUND');
    expect(error.payload).toEqual({ streamId: other });
  });

  describe('поток чужой школы — тот же «не найден»', () => {
    const FOREIGN = 'b0000000-0000-4000-8000-000000000002';
    beforeEach(() =>
      env.streams.seed(state('enrollment', { schoolId: FOREIGN })),
    );

    it.each([
      ['организатор школы', organizer],
      ['админ', admin],
    ] as const)('%s не правит чужой поток', async (_, caller) => {
      const res = await uc().handle({ ...base, title: 'Другое' }, caller, REQ);

      expect(expectErr(res, 'STREAM_NOT_FOUND').payload).toEqual({
        streamId: STREAM,
      });
      nothingWritten();
    });
  });
});

describe('EditStreamUc — набор: правится всё', () => {
  beforeEach(() => env.streams.seed(state('enrollment')));

  it('все девять полей сразу: тексты как есть, день → начало дня школы, слово записано', async () => {
    const res = await uc().handle(
      {
        ...base,
        title: 'Новое название',
        description: 'Новое описание',
        goal: 'Цель',
        result: 'Результат',
        rules: 'Правила',
        targetAudience: 'Аудитория',
        additional: 'Дополнительно',
        startDay: FUTURE_DAY,
        enrollmentKey: 'зимний-набор',
      },
      mentor,
      REQ,
    );

    expect(expectOk(res)).toEqual({ changed: true });
    expect(savedState()).toEqual({
      ...state('enrollment'),
      title: 'Новое название',
      description: 'Новое описание',
      goal: 'Цель',
      result: 'Результат',
      rules: 'Правила',
      targetAudience: 'Аудитория',
      additional: 'Дополнительно',
      startDate: FUTURE_START,
      enrollmentKey: 'зимний-набор',
      enrollmentKeyChangedAt: T0,
      updatedAt: T0,
      version: 1,
    });
  });

  // Граница счёта неверных попыток (Р-7, В10): правка слова — одна запись в
  // потоке, чужие агрегаты (попытки) не пишутся (D-15).
  it('установка слова ставит момент смены — «сейчас»', async () => {
    expectOk(
      await uc().handle({ ...base, enrollmentKey: 'новое' }, mentor, REQ),
    );

    expect(savedState().enrollmentKeyChangedAt).toBe(T0);
  });

  it('замена слова сдвигает момент на «сейчас»', async () => {
    env.streams.seed(
      state('enrollment', {
        enrollmentKey: 'старое',
        enrollmentKeyChangedAt: T0 - 60_000,
      }),
    );

    expectOk(
      await uc().handle({ ...base, enrollmentKey: 'новое' }, mentor, REQ),
    );

    expect(savedState().enrollmentKeyChangedAt).toBe(T0);
  });

  it('те же слово или правка других полей — момент не ставится и не сдвигается', async () => {
    env.streams.seed(state('enrollment', { enrollmentKey: 'слово' }));

    expectOk(
      await uc().handle(
        { ...base, enrollmentKey: 'слово', goal: 'Цель' },
        mentor,
        REQ,
      ),
    );

    expect('enrollmentKeyChangedAt' in savedState()).toBe(false);
  });

  it('правка не публикует событий', async () => {
    expectOk(await uc().handle({ ...base, title: 'Другое' }, mentor, REQ));

    expect(env.ctx.published).toEqual([]);
  });

  it('ничего не прислано — changed: false, ничего не записано', async () => {
    const res = await uc().handle(base, mentor, REQ);

    expect(expectOk(res)).toEqual({ changed: false });
    nothingWritten();
  });

  it('те же значения — changed: false, запись, версия и updatedAt прежние', async () => {
    env.streams.seed(
      state('enrollment', { goal: 'Цель', enrollmentKey: 'слово' }),
    );

    const res = await uc().handle(
      {
        ...base,
        title: 'Поток JS-1',
        goal: 'Цель',
        startDay: '2026-06-01',
        enrollmentKey: 'слово',
      },
      mentor,
      REQ,
    );

    expect(expectOk(res)).toEqual({ changed: false });
    nothingWritten();
    expect(savedState().version).toBe(0);
  });

  it.each(['goal', 'result', 'rules', 'targetAudience', 'additional'] as const)(
    'null очищает %s: ключа в записи нет',
    async (field) => {
      env.streams.seed(state('enrollment', { [field]: 'было' }));

      const res = await uc().handle({ ...base, [field]: null }, mentor, REQ);

      expect(expectOk(res)).toEqual({ changed: true });
      expect(field in savedState()).toBe(false);
    },
  );

  it('null у слова убирает его: запись свободная, ключа в записи нет', async () => {
    env.streams.seed(state('enrollment', { enrollmentKey: 'слово' }));

    const res = await uc().handle(
      { ...base, enrollmentKey: null },
      mentor,
      REQ,
    );

    expect(expectOk(res)).toEqual({ changed: true });
    expect('enrollmentKey' in savedState()).toBe(false);
    expect(savedState().enrollmentKeyChangedAt).toBe(T0);
  });
});

describe('EditStreamUc — день старта: «не в прошлом» по дню школы', () => {
  beforeEach(() => env.streams.seed(state('enrollment')));

  it('сегодня — допустим, старт — начало сегодняшнего дня школы', async () => {
    env.streams.seed(
      state('enrollment', { startDate: Date.UTC(2026, 5, 10, 19) }),
    );

    const res = await uc().handle(
      { ...base, startDay: '2026-06-01' },
      mentor,
      REQ,
    );

    expect(expectOk(res)).toEqual({ changed: true });
    expect(savedState().startDate).toBe(Date.UTC(2026, 4, 31, 19));
  });

  it('вчера — STREAM_START_IN_PAST (validation), ничего не записано', async () => {
    const res = await uc().handle(
      { ...base, startDay: '2026-05-31' },
      mentor,
      REQ,
    );

    expect(expectErr(res, 'STREAM_START_IN_PAST').kind).toBe('validation');
    nothingWritten();
  });

  it('00:00 местного — вчерашний день уже в прошлом, 23:59:59 — ещё нет', async () => {
    env.ctx.setNow(Date.UTC(2026, 4, 31, 18, 59, 59));
    expectOk(
      await uc().handle({ ...base, startDay: '2026-05-31' }, mentor, REQ),
    );

    env.streams.seed(state('enrollment'));
    env.ctx.setNow(Date.UTC(2026, 4, 31, 19));
    const res = await uc().handle(
      { ...base, startDay: '2026-05-31' },
      mentor,
      REQ,
    );

    expectErr(res, 'STREAM_START_IN_PAST');
  });

  describe('старый поток со стартом со временем, уже прошедшим', () => {
    /** 09:00 UTC 20.05.2026 = 14:00 местного: день школы — 2026-05-20, он в прошлом. */
    const OLD_START = Date.UTC(2026, 4, 20, 9);
    beforeEach(() =>
      env.streams.seed(state('enrollment', { startDate: OLD_START })),
    );

    it('правка названия без дня не падает «в прошлом», старт прежний', async () => {
      const res = await uc().handle({ ...base, title: 'Другое' }, mentor, REQ);

      expect(expectOk(res)).toEqual({ changed: true });
      expect(savedState()).toMatchObject({
        title: 'Другое',
        startDate: OLD_START,
      });
    });

    it('форма шлёт прежний день вместе с названием: день не изменился — не «в прошлом», время не теряется', async () => {
      const res = await uc().handle(
        { ...base, title: 'Другое', startDay: '2026-05-20' },
        mentor,
        REQ,
      );

      expect(expectOk(res)).toEqual({ changed: true });
      expect(savedState().startDate).toBe(OLD_START);
    });

    it('один прежний день — changed: false, ничего не записано', async () => {
      const res = await uc().handle(
        { ...base, startDay: '2026-05-20' },
        mentor,
        REQ,
      );

      expect(expectOk(res)).toEqual({ changed: false });
      nothingWritten();
    });

    it('другой прошедший день — STREAM_START_IN_PAST', async () => {
      const res = await uc().handle(
        { ...base, startDay: '2026-05-21' },
        mentor,
        REQ,
      );

      expectErr(res, 'STREAM_START_IN_PAST');
      nothingWritten();
    });
  });
});

describe('EditStreamUc — инвариант «статус × поле»', () => {
  describe.each(['active', 'completed'] as const)(
    'поток в статусе %s',
    (status) => {
      beforeEach(() =>
        env.streams.seed(
          state(status, { enrollmentKey: 'слово', goal: 'Цель' }),
        ),
      );

      it('тексты правятся', async () => {
        const res = await uc().handle(
          { ...base, title: 'Другое', goal: null, rules: 'Правила' },
          mentor,
          REQ,
        );

        expect(expectOk(res)).toEqual({ changed: true });
        expect(savedState()).toMatchObject({
          title: 'Другое',
          rules: 'Правила',
          version: 1,
        });
        expect('goal' in savedState()).toBe(false);
      });

      it('форма шлёт всё как есть, дата и слово прежние — тексты проходят', async () => {
        const res = await uc().handle(
          {
            ...base,
            title: 'Другое',
            startDay: '2026-06-01',
            enrollmentKey: 'слово',
          },
          organizer,
          REQ,
        );

        expect(expectOk(res)).toEqual({ changed: true });
        expect(savedState()).toMatchObject({
          title: 'Другое',
          startDate: START,
          enrollmentKey: 'слово',
        });
      });

      it('новый день — STREAM_ENROLLMENT_FIELDS_LOCKED (conflict), ничего не записано', async () => {
        const res = await uc().handle(
          { ...base, startDay: FUTURE_DAY },
          mentor,
          REQ,
        );

        expect(expectErr(res, 'STREAM_ENROLLMENT_FIELDS_LOCKED').kind).toBe(
          'conflict',
        );
        nothingWritten();
      });

      it.each([
        ['новое слово', 'другое-слово'],
        ['очистка слова', null],
      ])(
        '%s — STREAM_ENROLLMENT_FIELDS_LOCKED, ничего не записано',
        async (_, key) => {
          const res = await uc().handle(
            { ...base, enrollmentKey: key },
            mentor,
            REQ,
          );

          expectErr(res, 'STREAM_ENROLLMENT_FIELDS_LOCKED');
          nothingWritten();
        },
      );

      it('название вместе с новым днём — отказ целиком, название не записано', async () => {
        const res = await uc().handle(
          { ...base, title: 'Другое', startDay: FUTURE_DAY },
          mentor,
          REQ,
        );

        expectErr(res, 'STREAM_ENROLLMENT_FIELDS_LOCKED');
        nothingWritten();
      });
    },
  );

  describe('архив — не меняется ничего', () => {
    beforeEach(() =>
      env.streams.seed(state('archived', { enrollmentKey: 'слово' })),
    );

    it.each([
      ['название', { title: 'Другое' }],
      ['очистка цели', { goal: null }],
      ['день старта', { startDay: FUTURE_DAY }],
      ['слово', { enrollmentKey: 'другое-слово' }],
    ])(
      '%s — STREAM_ARCHIVED_READONLY (conflict), ничего не записано',
      async (_, change) => {
        const res = await uc().handle({ ...base, ...change }, mentor, REQ);

        expect(expectErr(res, 'STREAM_ARCHIVED_READONLY').kind).toBe(
          'conflict',
        );
        nothingWritten();
      },
    );
  });
});

describe('EditStreamUc — версия (D-57)', () => {
  beforeEach(() => env.streams.seed(state('enrollment', { version: 3 })));

  it('expectedVersion не совпадает — VERSION_CONFLICT, ничего не записано', async () => {
    const res = await uc().handle(
      { ...base, title: 'Другое', expectedVersion: 2 },
      mentor,
      REQ,
    );

    expect(expectErr(res, 'VERSION_CONFLICT').payload).toEqual({
      aggregate: 'stream',
      uuid: STREAM,
    });
    nothingWritten();
  });

  it('expectedVersion совпадает — правка применена, версия растёт', async () => {
    const res = await uc().handle(
      { ...base, title: 'Другое', expectedVersion: 3 },
      mentor,
      REQ,
    );

    expect(expectOk(res)).toEqual({ changed: true });
    expect(savedState()).toMatchObject({ title: 'Другое', version: 4 });
  });

  it('expectedVersion не передан — сверки нет', async () => {
    expectOk(await uc().handle({ ...base, title: 'Другое' }, mentor, REQ));
  });
});
