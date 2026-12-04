import { describe, expect, it } from 'bun:test';
import { StudentErrors } from './student.errors';

describe('StudentErrors — тексты, видимые пользователю', () => {
  it('тексты переходов и выбора «что дальше» не содержат сырого статуса (Т10)', () => {
    for (const code of [
      'NOT_STUDYING',
      'NOT_COMPLETABLE',
      'NOT_ENROLLED',
      'NOT_COMPLETED',
      'NEXT_NOT_ALLOWED',
      'STUDY_CLOSED',
      'STEP_NOT_CURRENT',
      'TOO_MANY_ATTEMPTS',
    ] as const) {
      expect(StudentErrors[code].label).not.toMatch(
        /'(enrolled|active|abandoned|advanced|not_advanced|unfinished)'/,
      );
    }
  });

  it('NEXT_NOT_ALLOWED называет единственный итог «Пройден»: «пройден, но не освоен» не читает отказ про себя как «я же прошёл» (В-1)', () => {
    expect(StudentErrors.NEXT_NOT_ALLOWED.label).toBe(
      '«Дальше» доступно только при итоге «Пройден».',
    );
  });
});
