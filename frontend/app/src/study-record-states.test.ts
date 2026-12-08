import { describe, expect, test } from 'bun:test';
import type { StudentStatus } from '@u7-scl/domain/stream/contract';
import { StudyRecordStates } from './study-record-states';

// Правило состояния записи — одно на хаб учёбы и экран прогресса: закрытую
// запись определяет статус домена, живую — старт потока и признак домена
// «ждёт итога»; шаги экран не считает.

const closed = (status: StudentStatus) => ({
  status,
  inProgress: false,
  enrolled: false,
});

const live = (enrolled: boolean) => ({
  status: enrolled ? ('enrolled' as const) : ('active' as const),
  inProgress: true,
  enrolled,
});

describe('StudyRecordStates', () => {
  test.each([
    ['abandoned', 'left'],
    ['advanced', 'advanced'],
    ['not_advanced', 'notAdvanced'],
    ['unfinished', 'unfinished'],
    // Заявка и отклонённая заявка — свои состояния (не «ждёт старта» и не «ушёл»).
    ['requested', 'requested'],
    ['declined', 'declined'],
  ] as const)('закрытая запись %s — состояние %s', (status, state) => {
    expect(StudyRecordStates.of(closed(status), false)).toBe(state);
  });

  test('закрытая запись не «ждёт итога», даже если признак пришёл', () => {
    expect(StudyRecordStates.of(closed('advanced'), true)).toBe('advanced');
  });

  test('зачислен, поток не запущен — ждёт старта', () => {
    expect(StudyRecordStates.of(live(true), false)).toBe('waiting');
  });

  test.each([
    [false, 'studying'],
    [true, 'programDone'],
  ] as const)('учится, признак домена %s — %s', (awaits, state) => {
    expect(StudyRecordStates.of(live(false), awaits)).toBe(state);
  });
});
