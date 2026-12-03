import { beforeEach, describe, expect, it } from 'bun:test';
import {
  CourseModuleDef,
  GetModuleSnapshotUcDef,
} from '@u7-scl/domain/course/contract';
import { StreamNumeratorArDef } from '@u7-scl/domain/stream';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { err } from 'dmg-core';
import { ModuleFacades, VersionConflict } from 'dmg-core/app';
import { expectErr, expectOk, StubFacade } from 'dmg-core/testing';
import { StreamNumeratorId } from '../../stream-numerator/stream-numerator-id';
import { CreateStreamUc } from './create-stream.uc';
import {
  contentSnapshot,
  FUTURE_DAY,
  FUTURE_START,
  guestRole,
  MENTOR_ID,
  MODULE,
  makeEnv,
  mentor,
  REQ,
  SCHOOL,
  STREAM_NUMBER_BASE,
  T0,
} from './stream-uc.fixture';

// Перенос `api/stream/create-stream-uc.test.ts`.
// Сохраняется: статус enrollment, необязательные поля, ключа без enrollmentKey нет,
// schoolId — школа приложения, снимок модуля в момент создания, created после
// записи, гость и не-ментор — отказ. Новое: ментор — субъект.
// Ф2: вход — день школы `startDay`, в состоянии — начало этого дня в зоне
// школы; «в прошлом» — по дню школы от часов приложения; полей группы на
// входе нет. Зона школы — Asia/Oral (UTC+5), `T0` — 15:00 местного 01.06.2026.

let env: ReturnType<typeof makeEnv>;
let uc: CreateStreamUc;

beforeEach(() => {
  env = makeEnv();
  uc = new CreateStreamUc(env.deps, StreamModuleDef);
});

const input = {
  title: 'Новый курс',
  description: 'Описание',
  moduleId: MODULE,
  startDay: FUTURE_DAY,
};

describe('CreateStreamUc — успех', () => {
  it('ментор создаёт поток: enrollment, mentorId из субъекта, schoolId из школы, старт — начало дня школы, снимок модуля', async () => {
    const { streamId } = expectOk(await uc.handle(input, mentor, REQ));

    expect(env.streams.saved).toHaveLength(1);
    expect(env.streams.saved[0]).toEqual({
      uuid: streamId,
      schoolId: SCHOOL,
      mentorId: MENTOR_ID,
      title: 'Новый курс',
      description: 'Описание',
      moduleId: MODULE,
      startDate: FUTURE_START,
      status: 'enrollment',
      contentSnapshot,
      createdAt: T0,
      updatedAt: T0,
      version: 0,
    });
    expect(env.ctx.published).toHaveLength(1);
    expect(env.ctx.published[0]).toMatchObject({
      name: 'stream.stream.created',
      aggregateId: streamId,
      payload: { streamId, moduleId: MODULE },
    });
  });

  it('снимок модуля берётся у курса по moduleId от имени операции', async () => {
    expectOk(await uc.handle(input, mentor, REQ));

    expect(env.course.received).toHaveLength(1);
    expect(env.course.received[0]?.input).toEqual({ moduleId: MODULE });
  });

  it('необязательные поля копируются, enrollmentKey сохраняется', async () => {
    const optional = {
      goal: 'Цель',
      result: 'Результат',
      rules: 'Правила',
      additional: 'Доп',
      targetAudience: 'Студенты',
      enrollmentKey: 'секретное-слово',
    };
    expectOk(await uc.handle({ ...input, ...optional }, mentor, REQ));

    expect(env.streams.saved[0]).toMatchObject(optional);
  });

  it('без enrollmentKey ключа в записи нет', async () => {
    expectOk(await uc.handle(input, mentor, REQ));

    expect('enrollmentKey' in (env.streams.saved[0] ?? {})).toBe(false);
  });

  it('пустое enrollmentKey — INPUT_VALIDATION: слово не «слова нет»', async () => {
    const res = await uc.handle({ ...input, enrollmentKey: '' }, mentor, REQ);

    expectErr(res, 'INPUT_VALIDATION');
    expect(env.streams.saved).toEqual([]);
  });
});

describe('CreateStreamUc — день старта', () => {
  const saved = () => env.streams.saved[0]?.startDate;

  it('сегодня по дню школы — допустим, старт — начало этого дня (уже прошедший момент)', async () => {
    expectOk(
      await uc.handle({ ...input, startDay: '2026-06-01' }, mentor, REQ),
    );

    expect(saved()).toBe(Date.UTC(2026, 4, 31, 19));
  });

  it('вчера — STREAM_START_IN_PAST (validation), ничего не записано, события нет', async () => {
    const res = await uc.handle(
      { ...input, startDay: '2026-05-31' },
      mentor,
      REQ,
    );

    expect(expectErr(res, 'STREAM_START_IN_PAST').kind).toBe('validation');
    expect(env.streams.saved).toEqual([]);
    expect(env.numerators.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });

  it('23:59:59 местного — вчерашний день ещё «сегодня»', async () => {
    env.ctx.setNow(Date.UTC(2026, 4, 31, 18, 59, 59));

    expectOk(
      await uc.handle({ ...input, startDay: '2026-05-31' }, mentor, REQ),
    );

    expect(saved()).toBe(Date.UTC(2026, 4, 30, 19));
  });

  it('00:00 местного — тот же день уже «в прошлом»', async () => {
    env.ctx.setNow(Date.UTC(2026, 4, 31, 19));

    const res = await uc.handle(
      { ...input, startDay: '2026-05-31' },
      mentor,
      REQ,
    );

    expectErr(res, 'STREAM_START_IN_PAST');
    expect(env.streams.saved).toEqual([]);
  });
});

describe('CreateStreamUc — отказы', () => {
  it('пользователь с ролью GUEST — ACCESS_DENIED, ничего не записано', async () => {
    const res = await uc.handle(input, guestRole, REQ);

    expectErr(res, 'ACCESS_DENIED');
    expect(env.streams.saved).toEqual([]);
    expect(env.numerators.saved).toEqual([]);
    expect(env.course.received).toEqual([]);
  });

  it('модуль не найден — MODULE_NOT_FOUND (ModuleErrors.NOT_FOUND, Т8), ничего не записано', async () => {
    const missing = new StubFacade(CourseModuleDef).answer(
      GetModuleSnapshotUcDef,
      () =>
        err({
          code: 'MODULE_NOT_FOUND',
          kind: 'not_found',
          label: 'Модуль не найден',
          description: 'Модуль не найден',
          payload: { moduleId: MODULE },
        }) as never,
    );
    const failed = new CreateStreamUc(
      { ...env.deps, facades: new ModuleFacades([missing]) },
      StreamModuleDef,
    );

    const res = await failed.handle(input, mentor, REQ);

    expectErr(res, 'MODULE_NOT_FOUND');
    expect(env.streams.saved).toEqual([]);
    expect(env.numerators.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });
});

const numeratorId = StreamNumeratorId.of(SCHOOL);
const lastNumberOf = () =>
  env.numerators.restoredOrThrow(numeratorId).snapshot().lastNumber;
/** Агрегаты, записанные последней единицей работы, по порядку записи. */
const writtenAggregates = () =>
  (env.ctx.oplog.records.at(-1)?.writes ?? []).map((w) => w.aggregate);

describe('CreateStreamUc — номер потока (Ф7а)', () => {
  it('первый поток школы: номер основание + 1 = 10; нумератор записан раньше потока в одной UoW', async () => {
    expectOk(await uc.handle(input, mentor, REQ));

    expect(writtenAggregates()).toEqual(['stream-numerator', 'stream']);
    expect(env.numerators.saved).toHaveLength(1);
    expect(env.numerators.saved[0]).toEqual({
      uuid: numeratorId,
      lastNumber: 10,
      createdAt: T0,
      updatedAt: T0,
      version: 1,
    });
  });

  it('номер в название не подставляется: у потока название из входа', async () => {
    expectOk(await uc.handle({ ...input, title: 'Свой курс' }, mentor, REQ));

    expect(env.streams.saved[0]?.title).toBe('Свой курс');
    expect(lastNumberOf()).toBe(10);
  });

  it('два создания подряд — 10 и 11; запись одна, версия растёт; название с чужим номером счёт не меняет', async () => {
    expectOk(await uc.handle({ ...input, title: 'Свой курс' }, mentor, REQ));
    env.ctx.setNow(T0 + 1000);
    expectOk(await uc.handle({ ...input, title: 'Курс 10' }, mentor, REQ));

    expect(env.numerators.saved.map((s) => s.lastNumber)).toEqual([10, 11]);
    expect(env.numerators.saved[1]).toMatchObject({
      uuid: numeratorId,
      createdAt: T0,
      updatedAt: T0 + 1000,
      version: 2,
    });
    expect(env.streams.saved).toHaveLength(2);
  });

  it('нумератор уже есть: счёт продолжается от lastNumber, основание не читается', async () => {
    env.numerators.seed({
      uuid: numeratorId,
      lastNumber: 41,
      createdAt: T0,
      updatedAt: T0,
      version: 3,
    });

    expectOk(await uc.handle(input, mentor, REQ));

    expect(env.numerators.saved[0]).toMatchObject({
      lastNumber: 42,
      version: 4,
    });
    expect(writtenAggregates()).toEqual(['stream-numerator', 'stream']);
  });

  it('отказ номер не тратит: после отказов первый успешный поток получает 10', async () => {
    expectErr(await uc.handle(input, guestRole, REQ), 'ACCESS_DENIED');
    expectErr(
      await uc.handle({ ...input, startDay: '2026-05-31' }, mentor, REQ),
      'STREAM_START_IN_PAST',
    );
    expect(env.numerators.saved).toEqual([]);

    expectOk(await uc.handle(input, mentor, REQ));

    expect(lastNumberOf()).toBe(10);
    expect(env.numerators.saved).toHaveLength(1);
  });

  it('конфликт версии нумератора: VERSION_CONFLICT, поток не записан, события нет', async () => {
    env.numerators.save = async () => {
      throw new VersionConflict(StreamNumeratorArDef, numeratorId);
    };

    const res = await uc.handle(input, mentor, REQ);

    expectErr(res, 'VERSION_CONFLICT');
    expect(env.streams.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });

  it('два первых создания разом: номер не выдан дважды — счёт по числу успешных, проигравший получает VERSION_CONFLICT без потока', async () => {
    const results = await Promise.all([
      uc.handle(input, mentor, REQ),
      uc.handle(input, mentor, REQ),
    ]);

    const succeeded = results.filter((r) => r.ok).length;
    expect(
      results.filter((r) => !r.ok).map((r) => (r.ok ? '' : r.error.code)),
    ).toEqual(Array(results.length - succeeded).fill('VERSION_CONFLICT'));
    expect(lastNumberOf()).toBe(STREAM_NUMBER_BASE + succeeded);
    expect(env.streams.saved).toHaveLength(succeeded);
  });
});
