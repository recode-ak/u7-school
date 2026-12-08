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
      'REQUEST_PENDING',
      'LEFT_THIS_STREAM',
      'REQUEST_NOT_PENDING',
      'NOT_ABANDONED',
      'RETURN_CLOSED',
      'STUDYING_THIS_STREAM',
    ] as const) {
      expect(StudentErrors[code].label).not.toMatch(
        /'(enrolled|active|abandoned|advanced|not_advanced|unfinished|requested|declined)'/,
      );
    }
  });

  it('STUDYING_THIS_STREAM: код STUDENT_STUDYING_THIS_STREAM, conflict, текст для человека', () => {
    expect(StudentErrors.STUDYING_THIS_STREAM.code).toBe(
      'STUDENT_STUDYING_THIS_STREAM',
    );
    expect(StudentErrors.STUDYING_THIS_STREAM.kind).toBe('conflict');
    expect(StudentErrors.STUDYING_THIS_STREAM.label).toBe(
      'Ты уже учишься в этом потоке',
    );
  });
});
