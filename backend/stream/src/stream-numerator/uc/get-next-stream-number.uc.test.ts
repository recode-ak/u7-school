import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectOk } from 'dmg-core/testing';
import {
  guestRole,
  makeEnv,
  mentor,
  otherMentor,
  REQ,
  SCHOOL,
  STREAM_NUMBER_BASE,
  T0,
} from '../../stream/uc/stream-uc.fixture';
import type { StreamUser } from '../../stream.module';
import { StreamNumeratorId } from '../stream-numerator-id';
import { GetNextStreamNumberUc } from './get-next-stream-number.uc';

// Ф7а, В4: «какой номер получит следующий поток школы» — для умолчания названия
// в мастере. Чтение: пишет не UC, а `createStream`; здесь только ответ и то, что
// спрос номер не расходует. Основание — `StreamDeps.streamNumberBase` (в стенде
// 9). Политика `allowAll`: номер не секрет, право создавать поток исполняет
// `createStream` на отправке (иначе отказ переехал бы на открытие формы).
// Счёт по версиям, выдачу и конфликты проверяют тесты агрегата и `createStream`.

let env: ReturnType<typeof makeEnv>;
const ask = (caller: Caller<StreamUser> = mentor) =>
  new GetNextStreamNumberUc(env.deps, StreamModuleDef).handle({}, caller, REQ);

const seedLast = (lastNumber: number) =>
  env.numerators.seed({
    uuid: StreamNumeratorId.of(SCHOOL),
    lastNumber,
    createdAt: T0,
    updatedAt: T0,
    version: 3,
  });

beforeEach(() => {
  env = makeEnv();
});

describe('GetNextStreamNumberUc — ответ', () => {
  it('записи нумератора нет — основание + 1, ничего не записано', async () => {
    const res = expectOk(await ask());

    expect(res).toEqual({ number: STREAM_NUMBER_BASE + 1 });
    expect(res.number).toBe(10);
    expect(env.numerators.saved).toEqual([]);
    expect(
      env.numerators.restored(StreamNumeratorId.of(SCHOOL)),
    ).toBeUndefined();
  });

  it('запись есть — lastNumber + 1, основание игнорируется, запись не тронута', async () => {
    seedLast(14);

    expect(expectOk(await ask())).toEqual({ number: 15 });

    expect(env.numerators.saved).toEqual([]);
    expect(
      env.numerators.restoredOrThrow(StreamNumeratorId.of(SCHOOL)).snapshot(),
    ).toMatchObject({ lastNumber: 14, version: 3 });
  });

  it('основание берётся из StreamDeps, а не зашито', async () => {
    const custom = new GetNextStreamNumberUc(
      { ...env.deps, streamNumberBase: 0 },
      StreamModuleDef,
    );

    expect(expectOk(await custom.handle({}, mentor, REQ))).toEqual({
      number: 1,
    });
  });

  it('спрос номер не расходует: подряд один и тот же ответ, событий нет', async () => {
    const first = expectOk(await ask());
    const second = expectOk(await ask());

    expect(second).toEqual(first);
    expect(env.ctx.published).toEqual([]);
  });
});

describe('GetNextStreamNumberUc — доступ (allowAll)', () => {
  it('отвечает и тому, кто не ментор школы: право создавать проверит createStream', async () => {
    expect(expectOk(await ask(guestRole))).toEqual({ number: 10 });
    expect(expectOk(await ask(otherMentor))).toEqual({ number: 10 });
  });
});
