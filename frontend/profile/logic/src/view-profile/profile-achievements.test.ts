import { describe, expect, test } from 'bun:test';
import { ProfileAchievements } from './profile-achievements';

// Достижения карточки: какие виды показать по источникам и в каком порядке.
// Порядок набора фиксирован (студент, ментор, автор) и не зависит от того,
// что нашлось первым; автором делает любой из двух источников — курсы или
// модули. Откуда источники читаются и что при отказе чтения — код экрана
// (`profile.scode.test.ts`).

const NONE = { student: false, mentor: false, courses: false, modules: false };

describe('ProfileAchievements — набор по источникам', () => {
  test.each([
    ['источников нет', {}, []],
    ['только студент', { student: true }, ['student']],
    ['только ментор', { mentor: true }, ['mentor']],
    ['автор по курсам', { courses: true }, ['author']],
    ['автор по модулям', { modules: true }, ['author']],
    [
      'курсы и модули вместе — автор один раз',
      { courses: true, modules: true },
      ['author'],
    ],
    [
      'ментор и студент — порядок набора, а не нахождения',
      { mentor: true, student: true },
      ['student', 'mentor'],
    ],
    [
      'все три',
      { student: true, mentor: true, courses: true },
      ['student', 'mentor', 'author'],
    ],
  ] as const)('%s', (_title, sources, expected) => {
    expect(ProfileAchievements.of({ ...NONE, ...sources })).toEqual([
      ...expected,
    ]);
  });
});
