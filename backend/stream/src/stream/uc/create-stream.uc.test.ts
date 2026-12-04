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
  FUTURE_START,
  guestRole,
  MENTOR_ID,
  MODULE,
  makeEnv,
  mentor,
  REQ,
  SCHOOL,
  T0,
} from './stream-uc.fixture';

// Перенос `api/stream/create-stream-uc.test.ts`.
// Сохраняется: статус enrollment, необязательные поля, ключа без enrollmentKey нет,
// schoolId — школа приложения, снимок модуля в момент создания, created после
// записи, гость и не-ментор — отказ. Новое: ментор — субъект.
// вход — момент старта UTC (дату и время по зоне школы переводит экран),
// в состоянии — он же; «в прошлом» — раньше часов приложения; место —
// необязательно; полей группы на входе нет. `T0` — 15:00 местного 01.06.2026.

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
  startDate: FUTURE_START,
};

describe('CreateStreamUc — успех', () => {
  it('ментор создаёт поток: enrollment, mentorId из субъекта, schoolId из школы, старт как пришёл, снимок модуля', async () => {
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

  it('необязательные поля копируются, место и enrollmentKey сохраняются', async () => {
    const optional = {
      goal: 'Цель',
      result: 'Результат',
      rules: 'Правила',
      additional: 'Доп',
      targetAudience: 'Студенты',
      venue: 'ул. Щукина, 5',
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

describe('CreateStreamUc — момент старта', () => {
  it('ровно сейчас — допустим, старт записан как пришёл', async () => {
    expectOk(await uc.handle({ ...input, startDate: T0 }, mentor, REQ));

    expect(env.streams.saved[0]?.startDate).toBe(T0);
  });

  it('минуту назад — STREAM_START_IN_PAST (validation): ничего не записано, номер не выдан, события нет', async () => {
    const res = await uc.handle(
      { ...input, startDate: T0 - 60_000 },
      mentor,
      REQ,
    );

    expect(expectErr(res, 'STREAM_START_IN_PAST').kind).toBe('validation');
    expect(env.streams.saved).toEqual([]);
    expect(env.numerators.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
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
/** Агрегаты, записанные последней единицей работы, по порядку записи. */
const writtenAggregates = () =>
  (env.ctx.oplog.records.at(-1)?.writes ?? []).map((w) => w.aggregate);

describe('CreateStreamUc — номер потока', () => {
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

  it('конфликт версии нумератора: VERSION_CONFLICT, поток не записан, события нет', async () => {
    env.numerators.save = async () => {
      throw new VersionConflict(StreamNumeratorArDef, numeratorId);
    };

    const res = await uc.handle(input, mentor, REQ);

    expectErr(res, 'VERSION_CONFLICT');
    expect(env.streams.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });
});
