import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import { StreamRules } from './stream.rules';
import type { StreamStudentFact } from './stream.types';

// Перенос `stream-ds.test.ts` (`StreamDs.completeStream`): пока у
// кого-то нетерминальный статус (active/enrolled) или ждущая заявка
// (requested), завершить поток нельзя; отклонённая заявка не мешает.
// «Завершён ли студент» отвечает студент: в факте это `settled`.

const U1 = '11111111-1111-4111-8111-111111111111';
const U2 = '22222222-2222-4222-8222-222222222222';
const U3 = '99999999-9999-4999-8999-999999999999';
const U4 = '44444444-4444-4444-8444-444444444444';

const fact = (
  userId: string,
  status: StreamStudentFact['status'],
  settled: boolean,
): StreamStudentFact => ({
  studentId: crypto.randomUUID(),
  userId,
  status,
  settled,
  inProgress: !settled,
  neverStarted: false,
});

const { studentsSettled } = StreamRules.rules;

describe('StreamRules.studentsSettled', () => {
  it('все студенты в конечном статусе — ok', () => {
    expectOk(
      studentsSettled.check({
        students: [
          fact(U1, 'abandoned', true),
          fact(U2, 'advanced', true),
          fact(U3, 'not_advanced', true),
          fact(U4, 'unfinished', true),
        ],
      }),
    );
  });

  it('active блокирует: STREAM_STUDENTS_IN_PROGRESS со списком { userId, status }', () => {
    const error = expectErr(
      studentsSettled.check({
        students: [fact(U1, 'abandoned', true), fact(U2, 'active', false)],
      }),
      'STREAM_STUDENTS_IN_PROGRESS',
    );
    expect(error.kind).toBe('conflict');
    expect(error.payload).toEqual({
      pending: [{ userId: U2, status: 'active' }],
    });
  });

  it('enrolled блокирует (дыра)', () => {
    const error = expectErr(
      studentsSettled.check({ students: [fact(U2, 'enrolled', false)] }),
      'STREAM_STUDENTS_IN_PROGRESS',
    );
    expect(error.payload).toEqual({
      pending: [{ userId: U2, status: 'enrolled' }],
    });
  });

  it('в списке — все незавершённые, в порядке фактов', () => {
    const error = expectErr(
      studentsSettled.check({
        students: [
          fact(U1, 'enrolled', false),
          fact(U2, 'advanced', true),
          fact(U3, 'active', false),
        ],
      }),
      'STREAM_STUDENTS_IN_PROGRESS',
    );
    expect(error.payload).toEqual({
      pending: [
        { userId: U1, status: 'enrolled' },
        { userId: U3, status: 'active' },
      ],
    });
  });

  it('ждущая заявка блокирует: STREAM_STUDENTS_IN_PROGRESS с { userId, status: requested }', () => {
    const error = expectErr(
      studentsSettled.check({
        students: [fact(U1, 'advanced', true), fact(U2, 'requested', false)],
      }),
      'STREAM_STUDENTS_IN_PROGRESS',
    );
    expect(error.kind).toBe('conflict');
    expect(error.payload).toEqual({
      pending: [{ userId: U2, status: 'requested' }],
    });
  });

  it('отклонённая заявка не блокирует', () => {
    expectOk(studentsSettled.check({ students: [fact(U1, 'declined', true)] }));
  });

  it('решает признак settled, а не название статуса', () => {
    expectOk(studentsSettled.check({ students: [fact(U1, 'active', true)] }));
  });
});

// Правило «старт не в прошлом»: сравнение моментов — старт вводится датой
// и временем по зоне школы, UC переводит его в момент UTC. `startDate` — только
// изменённый старт: не менялся (`undefined`) — правило не бьёт, иначе правка
// названия потока со старым стартом отказывала бы.
const { startNotInPast } = StreamRules.rules;
const NOW = Date.UTC(2026, 5, 1, 10, 0);
const MINUTE = 60_000;

describe('StreamRules.startNotInPast', () => {
  it('старт ровно сейчас — допустим', () => {
    expectOk(startNotInPast.check({ startDate: NOW, now: NOW }));
  });

  it('старт позже — допустим, даже сегодня через минуту', () => {
    expectOk(startNotInPast.check({ startDate: NOW + MINUTE, now: NOW }));
  });

  it('минуту назад — STREAM_START_IN_PAST (validation): сегодня, но время прошло', () => {
    const error = expectErr(
      startNotInPast.check({ startDate: NOW - MINUTE, now: NOW }),
      'STREAM_START_IN_PAST',
    );
    expect(error.kind).toBe('validation');
  });

  it('старт не менялся (startDate нет) — допустим при любом «сейчас»', () => {
    expectOk(startNotInPast.check({ now: NOW }));
  });
});
