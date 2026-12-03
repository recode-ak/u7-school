import { describe, expect, test } from 'bun:test';
import {
  REPEAT_LIMIT,
  REPEAT_WINDOW_MS,
  RepeatSignals,
} from './repeat-signals';

// Отсев повторов вступления и ухода участника группы студентов: один и тот же
// сигнал подряд не должен переписывать живые данные на каждый приём; смена
// вида («вошёл» → «вышел» → «вошёл») — новый факт и проходит.

const MINUTE = 60 * 1000;

/** Отсев на подставных часах: время двигает тест. */
const rig = (options: { readonly limit?: number } = {}) => {
  let current = 0;
  const repeats = new RepeatSignals({
    now: () => current,
    ...(options.limit !== undefined ? { limit: options.limit } : {}),
  });
  const advance = (ms: number) => {
    current += ms;
  };
  return { repeats, advance };
};

describe('RepeatSignals: окно повтора', () => {
  test('первый сигнал пары (вид, участник) проходит', () => {
    const { repeats } = rig();

    expect(repeats.accept({ kind: 'joined', member: '1003' })).toBe(true);
  });

  test('повтор в окне — отсеян, и повторно тоже', () => {
    const { repeats, advance } = rig();
    const one = { kind: 'joined', member: '1003' } as const;

    expect(repeats.accept(one)).toBe(true);
    advance(REPEAT_WINDOW_MS - MINUTE);
    expect(repeats.accept(one)).toBe(false);
    expect(repeats.accept(one)).toBe(false);
  });

  test('после окна сигнал пары проходит снова', () => {
    const { repeats, advance } = rig();
    const one = { kind: 'joined', member: '1003' } as const;

    repeats.accept(one);
    advance(REPEAT_WINDOW_MS);

    expect(repeats.accept(one)).toBe(true);
  });

  test('вид и участник независимы: другой участник и другой вид проходят', () => {
    const { repeats } = rig();

    repeats.accept({ kind: 'joined', member: '1003' });

    expect(repeats.accept({ kind: 'joined', member: '1004' })).toBe(true);
    expect(repeats.accept({ kind: 'left', member: '1003' })).toBe(true);
  });

  test('смена вида — новый факт: «вошёл», «вышел», «вошёл» проходят; повтор «вошёл» подряд отсеян', () => {
    const { repeats } = rig();
    const joined = { kind: 'joined', member: '1003' } as const;
    const left = { kind: 'left', member: '1003' } as const;

    expect(repeats.accept(joined)).toBe(true);
    expect(repeats.accept(left)).toBe(true);
    expect(repeats.accept(joined)).toBe(true);
    expect(repeats.accept(joined)).toBe(false);
    expect(repeats.accept(left)).toBe(true);
  });

  test.each(['added', 'removed', 'requested'] as const)(
    'вид «%s» не отсеивается: два сигнала одного участника проходят',
    (kind) => {
      const { repeats } = rig();

      expect(repeats.accept({ kind, member: '1003' })).toBe(true);
      expect(repeats.accept({ kind, member: '1003' })).toBe(true);
    },
  );

  test('сигнал без участника не отсекается: пара не определена', () => {
    const { repeats } = rig();

    expect(repeats.accept({ kind: 'joined' })).toBe(true);
    expect(repeats.accept({ kind: 'joined' })).toBe(true);
  });
});

describe('RepeatSignals: предел памяти', () => {
  test(`сверх ${REPEAT_LIMIT} пар вытесняются старейшие: их сигнал проходит снова`, () => {
    const { repeats } = rig({ limit: 2 });

    expect(repeats.accept({ kind: 'joined', member: '1' })).toBe(true);
    expect(repeats.accept({ kind: 'joined', member: '2' })).toBe(true);
    expect(repeats.accept({ kind: 'joined', member: '3' })).toBe(true);

    expect(repeats.accept({ kind: 'joined', member: '1' })).toBe(true);
    expect(repeats.accept({ kind: 'joined', member: '3' })).toBe(false);
  });

  test('принятый повтор пары обновляет её место: вытесняется давняя пара', () => {
    const { repeats, advance } = rig({ limit: 2 });

    repeats.accept({ kind: 'joined', member: '1' });
    repeats.accept({ kind: 'joined', member: '2' });
    advance(REPEAT_WINDOW_MS);
    repeats.accept({ kind: 'joined', member: '1' });
    repeats.accept({ kind: 'joined', member: '3' });

    expect(repeats.accept({ kind: 'joined', member: '1' })).toBe(false);
    expect(repeats.accept({ kind: 'joined', member: '2' })).toBe(true);
  });
});
