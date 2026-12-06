import { describe, expect, test } from 'bun:test';
import {
  ExploreSchoolStoryDef,
  SchoolHubScreenDef,
  StudyHubScreenDef,
} from '@u7-scl/ui';
import { OpenSchoolBotUiAppDef } from './open-school-bot.ui-app';

// Исходы сторис `exploreSchool` и подсказки (D-UI-100), точка входа `study`.
// Состав модулей и связи сторис не проверяются: их держит граф (`arch:check`,
// UI-02, UI-06, UI-07, UI-24). Совпадение исходов с кодом моста проверяет тест
// файла `bridge/bridge.const.ts`: каналу `ui/` запрещено выходить относительным
// путём за свой каталог (D-OS-7).

describe('точка входа `study`: ссылка и команда /study', () => {
  test('вход `study` открывает хаб «Моя учёба» и называет `/study` в описании', () => {
    const entry = OpenSchoolBotUiAppDef.entries.study;

    expect(entry?.address).toEqual(StudyHubScreenDef.at({}));
    expect(entry?.description).toContain('/study');
  });
});

describe('исходы сторис `exploreSchool`', () => {
  test('исход один — `mainMenu`: в потоки хаб ведёт переходом, не выходом', () => {
    expect(Object.keys(ExploreSchoolStoryDef.outcomes)).toEqual(['mainMenu']);
  });

  test('`after` в исходе не задан — цель исхода оставляет платформа', () => {
    for (const outcome of Object.values(ExploreSchoolStoryDef.outcomes)) {
      expect(outcome.after).toBeUndefined();
    }
  });
});

describe('подсказки для человека (D-UI-100)', () => {
  test('у сторис `exploreSchool` подсказка отличается от описания', () => {
    const story = ExploreSchoolStoryDef.normalize();

    expect(story.hint).not.toBeUndefined();
    expect(story.hint).not.toBe(story.description);
  });

  test('у действий-переходов хаба подсказка отличается от описания и подписи', () => {
    const doors = Object.values(SchoolHubScreenDef.actions).filter(
      (action) => action.targets().length > 0,
    );

    expect(doors.map((action) => action.name)).toEqual([
      'streams',
      'reviews',
      'community',
      'info',
    ]);
    for (const action of doors) {
      expect(action.hint).not.toBeUndefined();
      expect(action.hint).not.toBe(action.description);
      expect(action.hint).not.toBe(action.label);
    }
  });
});
