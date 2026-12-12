import { describe, expect, test } from 'bun:test';
import {
  REPEAT_LIMIT,
  REPEAT_WINDOW_MS,
  RepeatSignals,
} from './repeat-signals';

// Отсев повторов ухода участника группы студентов: один и тот же уход подряд не
// должен переписывать живые данные на каждый приём. Повтор вступления проходит
// всегда: домен идемпотентен, а эхо исключения (ban + unban) пакет глушит —
// последним видом у исключённого остаётся `joined`, и отсев не пустил бы его,
// вошедшего снова, ни в уведомление, ни в «Участники без основания».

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
  test('первый сигнал участника проходит', () => {
    const { repeats } = rig();

    expect(repeats.accept({ kind: 'left', member: '1003' })).toBe(true);
  });

  test('«вышел» после «вышел» в окне — отсеян, и повторно тоже', () => {
    const { repeats, advance } = rig();
    const left = { kind: 'left', member: '1003' } as const;

    expect(repeats.accept(left)).toBe(true);
    advance(REPEAT_WINDOW_MS - MINUTE);
    expect(repeats.accept(left)).toBe(false);
    expect(repeats.accept(left)).toBe(false);
  });

  test('после окна «вышел» участника проходит снова', () => {
    const { repeats, advance } = rig();
    const left = { kind: 'left', member: '1003' } as const;

    repeats.accept(left);
    advance(REPEAT_WINDOW_MS);

    expect(repeats.accept(left)).toBe(true);
  });

  test('«вошёл» после «вошёл» проходит всегда: домен идемпотентен, эхо исключения пакет глушит', () => {
    const { repeats, advance } = rig();
    const joined = { kind: 'joined', member: '1003' } as const;

    expect(repeats.accept(joined)).toBe(true);
    advance(MINUTE);
    expect(repeats.accept(joined)).toBe(true);
  });

  test('вид и участник независимы: «вышел» → «вошёл» → «вышел» проходит, другой участник тоже; повтор «вышел» подряд отсеян', () => {
    const { repeats } = rig();
    const joined = { kind: 'joined', member: '1003' } as const;
    const left = { kind: 'left', member: '1003' } as const;

    expect(repeats.accept(left)).toBe(true);
    expect(repeats.accept(left)).toBe(false);
    expect(repeats.accept(joined)).toBe(true);
    expect(repeats.accept(left)).toBe(true);
    expect(repeats.accept(left)).toBe(false);
    expect(repeats.accept({ kind: 'left', member: '1004' })).toBe(true);
  });

  test.each(['added', 'removed', 'requested'] as const)(
    'вид «%s» не отсеивается: два сигнала одного участника проходят',
    (kind) => {
      const { repeats } = rig();

      expect(repeats.accept({ kind, member: '1003' })).toBe(true);
      expect(repeats.accept({ kind, member: '1003' })).toBe(true);
    },
  );

  test('сигнал без участника не отсекается: участник не определён', () => {
    const { repeats } = rig();

    expect(repeats.accept({ kind: 'left' })).toBe(true);
    expect(repeats.accept({ kind: 'left' })).toBe(true);
  });
});

describe('RepeatSignals: предел памяти', () => {
  test(`сверх ${REPEAT_LIMIT} участников вытесняются старейшие: их сигнал проходит снова`, () => {
    const { repeats } = rig({ limit: 2 });

    expect(repeats.accept({ kind: 'left', member: '1' })).toBe(true);
    expect(repeats.accept({ kind: 'left', member: '2' })).toBe(true);
    expect(repeats.accept({ kind: 'left', member: '3' })).toBe(true);

    expect(repeats.accept({ kind: 'left', member: '1' })).toBe(true);
    expect(repeats.accept({ kind: 'left', member: '3' })).toBe(false);
  });

  test('принятый повтор участника обновляет его место: вытесняется давний участник', () => {
    const { repeats, advance } = rig({ limit: 2 });

    repeats.accept({ kind: 'left', member: '1' });
    repeats.accept({ kind: 'left', member: '2' });
    advance(REPEAT_WINDOW_MS);
    repeats.accept({ kind: 'left', member: '1' });
    repeats.accept({ kind: 'left', member: '3' });

    expect(repeats.accept({ kind: 'left', member: '1' })).toBe(false);
    expect(repeats.accept({ kind: 'left', member: '2' })).toBe(true);
  });
});
