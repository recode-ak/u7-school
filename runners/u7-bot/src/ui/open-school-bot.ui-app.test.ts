import { describe, expect, test } from 'bun:test';
import {
  ExploreSchoolStoryDef,
  OpenSchoolUiSetDef,
  ReadScopeReviewsStoryDef,
  SchoolHubScreenDef,
  WriteReviewsStoryDef,
} from '@u7-scl/ui';
import { StoryTree, UiIds } from 'dmg-ui';
import { OpenSchoolBotUiAppDef } from './open-school-bot.ui-app';

// Дерево и исходы приложения школы — по D-UI-101: сторис `exploreSchool`
// (экраны без своего `access` и второго входа), её исходы — выходы хаба в
// старый механизм, подсказки — текст для человека (D-UI-100). Корни дерева
// отзывов — `writeReviews` и `readScopeReviews` без связей: входы в них —
// ссылки уведомлений. Совпадение исходов с кодом моста проверяет тест файла
// `bridge/bridge.const.ts`: каналу `ui/` запрещено выходить относительным
// путём за свой каталог (D-OS-7).

const ids = new UiIds(OpenSchoolUiSetDef);

describe('дерево приложения `openSchoolBot`', () => {
  test('корни дерева — `exploreSchool` без связей, `answerInvite` и `browseCourses` с желаниями, `writeReviews` и `readScopeReviews` без связей', () => {
    const tree = StoryTree.of(OpenSchoolBotUiAppDef);
    const roots = tree.roots();

    expect(roots.map((root) => root.name)).toEqual([
      'exploreSchool',
      'answerInvite',
      'browseCourses',
      'writeReviews',
      'readScopeReviews',
    ]);
    expect(roots[0]).toMatchObject({
      id: ids.story(ExploreSchoolStoryDef),
      children: [],
    });
    expect(roots[1]?.children.map((child) => child.name)).toEqual([
      'wishCourse',
      'wishModule',
    ]);
    expect(roots[2]?.children.map((child) => child.name)).toEqual([
      'wishCourse',
    ]);
    expect(roots[3]).toMatchObject({
      id: ids.story(WriteReviewsStoryDef),
      children: [],
    });
    expect(roots[4]).toMatchObject({
      id: ids.story(ReadScopeReviewsStoryDef),
      children: [],
    });
    expect(tree.omitted()).toEqual([]);
  });
});

describe('исходы сторис `exploreSchool`', () => {
  test('ключи исходов — `streams` и `mainMenu` в порядке объявления', () => {
    expect(Object.keys(ExploreSchoolStoryDef.outcomes)).toEqual([
      'streams',
      'mainMenu',
    ]);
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
