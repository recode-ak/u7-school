import { describe, expect, test } from 'bun:test';
import { LogLevel, parseLogLevel } from './logger';

// Разбор уровня логирования из текста админ-команды `/log_level`: строка —
// ввод человека, поэтому имена прототипа объекта (`constructor`, `__proto__`)
// уровнями не считаются.

describe('parseLogLevel', () => {
  test('четыре уровня и «all» (= debug) — без учёта регистра', () => {
    expect(
      ['debug', 'info', 'warn', 'error', 'all', 'WARN', 'Error'].map(
        parseLogLevel,
      ),
    ).toEqual([
      LogLevel.DEBUG,
      LogLevel.INFO,
      LogLevel.WARN,
      LogLevel.ERROR,
      LogLevel.DEBUG,
      LogLevel.WARN,
      LogLevel.ERROR,
    ]);
  });

  test('неизвестное имя и пустая строка — undefined', () => {
    expect(['bogus', '', ' debug', 'trace'].map(parseLogLevel)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  test('имена прототипа объекта — не уровни: constructor, __proto__, toString, hasOwnProperty, valueOf', () => {
    const names = [
      'constructor',
      '__proto__',
      'toString',
      'hasOwnProperty',
      'valueOf',
      'CONSTRUCTOR',
    ];

    expect(names.map(parseLogLevel)).toEqual(names.map(() => undefined));
  });
});
