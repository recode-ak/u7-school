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
    ] as const) {
      expect(StudentErrors[code].label).not.toMatch(
        /'(enrolled|active|abandoned|advanced|not_advanced|unfinished|requested|declined)'/,
      );
    }
  });

  it.each([
    ['REQUEST_PENDING', 'Заявка уже подана — ментор ещё не решил'],
    [
      'LEFT_THIS_STREAM',
      'Ты уже был в этом потоке — вернуться можно через ментора',
    ],
    ['REQUEST_NOT_PENDING', 'Заявка уже рассмотрена'],
  ] as const)('%s — conflict с текстом брифа', (code, label) => {
    expect(StudentErrors[code].kind).toBe('conflict');
    expect(StudentErrors[code].label).toBe(label);
  });

  it('ENROLLMENT_CLOSED: текст прежний, описание — набор или идущий поток', () => {
    expect(StudentErrors.ENROLLMENT_CLOSED.label).toBe(
      'Набор на поток закрыт.',
    );
    expect(StudentErrors.ENROLLMENT_CLOSED.description).toBe(
      'Записаться можно в поток в наборе или идущий',
    );
  });
});
