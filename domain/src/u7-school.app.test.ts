import { expect, test } from 'bun:test';
import { normalize } from 'dmg-core/graph';
import { U7SchoolAppDef } from './u7-school.app';

test('манифест школы: имя, тексты, масштаб и состав модулей', () => {
  expect(normalize(U7SchoolAppDef)).toEqual({
    dmg: 'app',
    name: 'u7-school',
    label: 'Школа u7',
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
