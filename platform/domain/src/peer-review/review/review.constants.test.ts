import { describe, expect, test } from 'bun:test';
import { AUTHOR_ROLE, RECIPIENT_ROLE } from './review.constants';

// Единственное место отображения направления отзыва в роль адресата и роль
// автора (`direction` = «автор_адресат»); фронт строит из пары свои карточки.

describe('направление отзыва → роли', () => {
  test.each([
    ['student_student', 'student', 'student'],
    ['mentor_student', 'mentor', 'student'],
    ['student_mentor', 'student', 'mentor'],
  ] as const)(
    '%s: автор — %s, адресат — %s',
    (direction, author, recipient) => {
      expect(AUTHOR_ROLE[direction]).toBe(author);
      expect(RECIPIENT_ROLE[direction]).toBe(recipient);
    },
  );
});
