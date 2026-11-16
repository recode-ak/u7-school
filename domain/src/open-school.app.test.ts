import { expect, test } from 'bun:test';
import { normalize } from 'dmg-core/graph';
import { OpenSchoolAppDef } from './open-school.app';

test('манифест приложения: имя, тексты, масштаб и состав модулей', () => {
  expect(normalize(OpenSchoolAppDef)).toEqual({
    dmg: 'app',
    name: 'open-school',
    label: 'Платформа школ Open School',
    description:
      'Обучение в потоках по курсам: пользователи, учебный контент, анкеты, желания пройти курс, взаимные проверки и досье студента.',
    visible: false,
    scale: 'school',
    modules: [
      'user',
      'course',
      'questionnaire',
      'stream',
      'wish',
      'peer-review',
      'dossier',
    ],
  });
});
