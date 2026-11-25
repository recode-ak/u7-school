import { expect, test } from 'bun:test';
import { normalize } from 'dmg-core/graph';
import { OpenSchoolAppDef } from './open-school.app';

test('состав приложения: входящие модули', () => {
  expect(normalize(OpenSchoolAppDef).modules).toEqual([
    'user',
    'course',
    'questionnaire',
    'stream',
    'wish',
    'peer-review',
    'dossier',
  ]);
});
