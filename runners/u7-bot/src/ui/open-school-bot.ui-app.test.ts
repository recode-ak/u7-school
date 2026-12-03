import { describe, expect, test } from 'bun:test';
import {
  DecideGroupJoinStoryDef,
  ExploreSchoolStoryDef,
  ManageStreamStoryDef,
  NewStreamStoryDef,
  OpenSchoolUiSetDef,
  ReviewAlumniStoryDef,
  ReviewOutsidersStoryDef,
  SchoolHubScreenDef,
  WriteReviewsStoryDef,
} from '@u7-scl/ui';
import { StoryTree, UiIds } from 'dmg-ui';
import { OpenSchoolBotUiAppDef } from './open-school-bot.ui-app';

// Дерево и исходы приложения школы — по D-UI-101: сторис `exploreSchool`
// (экраны без своего `access` и второго входа) ведёт цепочкой связей в каталог
// потоков, карточку потока и отзывы потока; её исход — выход хаба в главное
// меню старого механизма, подсказки — текст для человека (D-UI-100). Корни
// `manageStream` (экран кандидата, ведёт на карточку), `newStream` (мастер,
// ведёт на карточку созданного потока) и `writeReviews` (без связей): вход в
// `manageStream` и `writeReviews` — ссылка уведомления, в `newStream` — кнопка
// подменю через мост и ссылка `?start=newStream`. Корни `decideGroupJoin` и
// `reviewOutsiders` (Ф5.2, организаторы группы студентов) — без связей и без
// исходов: вход только по ссылке уведомления, возврат — «Назад» беседы. Корень
// `reviewAlumni` (Ф7.3, организаторы группы студентов) — без связей, вход только
// по ссылке уведомления, исход один — `mainMenu`. Совпадение
// исходов с кодом моста проверяет тест файла `bridge/bridge.const.ts`: каналу
// `ui/` запрещено выходить относительным путём за свой каталог (D-OS-7).

const ids = new UiIds(OpenSchoolUiSetDef);

describe('дерево приложения `openSchoolBot`', () => {
  test('корни дерева — `exploreSchool` с цепочкой потоков, отзывов, записи и «Что дальше?», `answerInvite` с желаниями и записью, `browseCourses` с желаниями, `manageStream` и `newStream` с переходом на карточку, `decideGroupJoin`, `reviewOutsiders` и `reviewAlumni` без связей, `writeReviews` без связей', () => {
    const tree = StoryTree.of(OpenSchoolBotUiAppDef);
    const roots = tree.roots();

    expect(roots.map((root) => root.name)).toEqual([
      'exploreSchool',
      'answerInvite',
      'browseCourses',
      'manageStream',
      'newStream',
      'decideGroupJoin',
      'reviewOutsiders',
      'reviewAlumni',
      'writeReviews',
    ]);
    expect(roots[0]).toMatchObject({ id: ids.story(ExploreSchoolStoryDef) });
    expect(roots[0]?.children.map((child) => child.name)).toEqual([
      'browseStreams',
    ]);
    const catalog = roots[0]?.children[0];
    expect(catalog?.children.map((child) => child.name)).toEqual([
      'viewStream',
    ]);
    const card = catalog?.children[0];
    expect(card?.children.map((child) => child.name)).toEqual([
      'readScopeReviews',
      'enrollInStream',
      'chooseNext',
    ]);
    const reviews = card?.children[0];
    expect(reviews?.children.map((child) => child.name)).toEqual([
      'viewStream',
    ]);
    expect(reviews?.children[0]?.again).toBe(true);
    const enroll = card?.children[1];
    expect(enroll?.children.map((child) => child.name)).toEqual(['viewStream']);
    expect(enroll?.children[0]?.again).toBe(true);
    const next = card?.children[2];
    expect(next?.children.map((child) => child.name)).toEqual(['viewStream']);
    expect(next?.children[0]?.again).toBe(true);
    expect(roots[1]?.children.map((child) => child.name)).toEqual([
      'wishCourse',
      'wishModule',
      'enrollInStream',
    ]);
    expect(roots[2]?.children.map((child) => child.name)).toEqual([
      'wishCourse',
    ]);
    expect(roots[3]).toMatchObject({ id: ids.story(ManageStreamStoryDef) });
    expect(roots[3]?.children.map((child) => child.name)).toEqual([
      'viewStream',
    ]);
    expect(roots[4]).toMatchObject({ id: ids.story(NewStreamStoryDef) });
    expect(roots[4]?.children.map((child) => child.name)).toEqual([
      'viewStream',
    ]);
    expect(roots[5]).toMatchObject({
      id: ids.story(DecideGroupJoinStoryDef),
      children: [],
    });
    expect(roots[6]).toMatchObject({
      id: ids.story(ReviewOutsidersStoryDef),
      children: [],
    });
    expect(roots[7]).toMatchObject({
      id: ids.story(ReviewAlumniStoryDef),
      children: [],
    });
    expect(roots[8]).toMatchObject({
      id: ids.story(WriteReviewsStoryDef),
      children: [],
    });
    expect(tree.omitted()).toEqual([]);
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
