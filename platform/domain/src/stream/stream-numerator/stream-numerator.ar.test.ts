import { describe, expect, it } from 'bun:test';
import { expectOk } from 'dmg-core/testing';
import * as v from 'valibot';
import { StreamNumeratorAr, StreamNumeratorArDef } from './stream-numerator.ar';

// Нумератор потоков школы (Ф7а, В1): запись на школу — «последний номер,
// выданный системой». Начальное значение — свойство школы (`base`), в запись
// оно не попадает: нет `lastNumber` — система ещё не выдавала, следующий номер
// `base + 1`; после первой выдачи `base` не читается. Агрегат без событий:
// версия закрывает гонку двух первых выдач. Часы — параметр `at` (DOM-14).
// Id выводит прикладной слой (`StreamNumeratorId`, ARC-02).

const NUMERATOR = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const BASE = 9;
const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 5, 1, 10);
const T1 = T0 + DAY;
const T2 = T1 + DAY;
const T3 = T2 + DAY;

const stored = (
  extra: Partial<Parameters<typeof StreamNumeratorAr.restore>[0]> = {},
) => ({
  uuid: NUMERATOR,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
  ...extra,
});

describe('StreamNumeratorAr.create', () => {
  it('пустой нумератор: номера ещё нет, createdAt = updatedAt = at, version 0, событий нет', () => {
    const ar = expectOk(StreamNumeratorAr.create({ uuid: NUMERATOR }, T0));

    expect(ar.snapshot()).toStrictEqual(stored());
    expect(ar.pullEvents()).toEqual([]);
    expect(v.safeParse(StreamNumeratorArDef.state, ar.snapshot()).success).toBe(
      true,
    );
  });
});

describe('StreamNumeratorAr.nextNumber', () => {
  it('записи без lastNumber: следующий номер — основание + 1', () => {
    const ar = StreamNumeratorAr.restore(stored());

    expect(ar.nextNumber(BASE)).toBe(10);
    expect(ar.nextNumber(0)).toBe(1);
  });

  it('есть lastNumber: следующий — lastNumber + 1, основание игнорируется', () => {
    const ar = StreamNumeratorAr.restore(stored({ lastNumber: 14 }));

    expect(ar.nextNumber(BASE)).toBe(15);
    expect(ar.nextNumber(1000)).toBe(15);
  });

  it('вопрос ничего не меняет: снимок и версия прежние, номер не расходуется', () => {
    const ar = StreamNumeratorAr.restore(stored({ lastNumber: 12 }));

    expect(ar.nextNumber(BASE)).toBe(13);
    expect(ar.nextNumber(BASE)).toBe(13);

    expect(ar.snapshot()).toStrictEqual(stored({ lastNumber: 12 }));
  });
});

describe('StreamNumeratorAr.issue', () => {
  it('первая выдача: основание + 1, lastNumber записан, updatedAt = at, версия растёт, createdAt прежний', () => {
    const ar = expectOk(StreamNumeratorAr.create({ uuid: NUMERATOR }, T0));

    expect(ar.issue(BASE, T1)).toBe(10);

    expect(ar.snapshot()).toStrictEqual(
      stored({ lastNumber: 10, updatedAt: T1, version: 1 }),
    );
    expect(ar.pullEvents()).toEqual([]);
  });

  it('подряд: 10, 11, 12 — каждая выдача двигает счёт и версию', () => {
    const ar = StreamNumeratorAr.restore(stored());

    expect([
      ar.issue(BASE, T1),
      ar.issue(BASE, T2),
      ar.issue(BASE, T3),
    ]).toEqual([10, 11, 12]);

    expect(ar.snapshot()).toStrictEqual(
      stored({ lastNumber: 12, updatedAt: T3, version: 3 }),
    );
  });

  it('после первой выдачи основание не читается: другое основание счёт не сдвигает', () => {
    const ar = StreamNumeratorAr.restore(stored());
    ar.issue(BASE, T1);

    expect(ar.issue(500, T2)).toBe(11);
    expect(ar.nextNumber(0)).toBe(12);
  });

  it('выданный номер совпадает с тем, что показывал nextNumber', () => {
    const ar = StreamNumeratorAr.restore(stored({ lastNumber: 20 }));
    const shown = ar.nextNumber(BASE);

    expect(ar.issue(BASE, T1)).toBe(shown);
  });
});

describe('StreamNumeratorAr.restore', () => {
  it('запись без lastNumber читается (D-36): без номера, снимок без ключа', () => {
    const ar = StreamNumeratorAr.restore(stored());

    expect('lastNumber' in ar.snapshot()).toBe(false);
    expect(ar.nextNumber(BASE)).toBe(10);
  });

  it('запись с lastNumber: снимок тот же, версия прежняя', () => {
    const ar = StreamNumeratorAr.restore(
      stored({ lastNumber: 11, version: 2 }),
    );

    expect(ar.snapshot()).toStrictEqual(stored({ lastNumber: 11, version: 2 }));
  });
});
