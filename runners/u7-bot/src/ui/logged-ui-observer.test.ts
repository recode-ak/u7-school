import { describe, expect, test } from 'bun:test';
import type { Logger } from 'dmg-core/app';
import type { UiRecord } from 'dmg-ui';
import { LoggedUiObserver } from './logged-ui-observer';

type Line = readonly [string, string, string, Record<string, unknown>?];

function recordingLogger(lines: Line[]): Logger {
  const put =
    (level: string) =>
    (source: string, message: string, meta?: Record<string, unknown>) => {
      lines.push([level, source, message, meta]);
    };
  return {
    debug: put('debug'),
    info: put('info'),
    warn: put('warn'),
    error: put('error'),
  };
}

const trace = {
  cause: { kind: 'request', requestId: 'r-1' },
  correlationId: 'r-1',
} as UiRecord['trace'];

describe('LoggedUiObserver', () => {
  test('дефект кода экрана — error с текстом, узлом и следом', () => {
    const lines: Line[] = [];
    new LoggedUiObserver(recordingLogger(lines)).record({
      kind: 'defect',
      node: 'openSchoolUi/peer-review/reviewHub',
      trace,
      instance: 'i-1',
      text: 'Экран reviewHub, действие open: строки cards — ключи строк повторяются',
    });

    expect(lines).toEqual([
      [
        'error',
        'dmg-ui',
        'Экран reviewHub, действие open: строки cards — ключи строк повторяются',
        {
          node: 'openSchoolUi/peer-review/reviewHub',
          instance: 'i-1',
          correlationId: 'r-1',
        },
      ],
    ]);
  });

  test('обычный ход экрана в лог не идёт', () => {
    const lines: Line[] = [];
    new LoggedUiObserver(recordingLogger(lines)).record({
      kind: 'opened',
      node: 'openSchoolUi/peer-review/reviewHub',
      trace,
      revision: 1,
    });

    expect(lines).toEqual([]);
  });
});
