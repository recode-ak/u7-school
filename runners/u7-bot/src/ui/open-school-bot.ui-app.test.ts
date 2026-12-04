import { describe, expect, test } from 'bun:test';
import * as ui from '@u7-scl/ui';
import {
  DecideGroupJoinStoryDef,
  ExploreSchoolStoryDef,
  ManageStreamStoryDef,
  NewStreamStoryDef,
  OpenSchoolUiSetDef,
  ProgramLessonScreenDef,
  ProgramProjectScreenDef,
  ProgramStepScreenDef,
  ReviewAlumniStoryDef,
  ReviewOutsidersStoryDef,
  SchoolHubScreenDef,
  StreamProgramScreenDef,
  StreamsUiModuleDef,
  ViewStreamStoryDef,
  WriteReviewsStoryDef,
} from '@u7-scl/ui';
import { StoryTree, UiIds } from 'dmg-ui';
import { OPEN_SCHOOL_BOT_ENTRY_POINTS } from './open-school-bot.const';
import { OpenSchoolBotUiAppDef } from './open-school-bot.ui-app';

// Дерево и исходы приложения школы — по D-UI-101: сторис `exploreSchool`
// (экраны без своего `access` и второго входа) ведёт цепочкой связей в каталог
// потоков, карточку потока и отзывы потока; её исход — выход хаба в главное
// меню старого механизма, подсказки — текст для человека (D-UI-100). Корни
// `manageStream` (экран кандидата, ведёт на карточку), `newStream` (мастер,
// ведёт на карточку созданного потока) и `writeReviews` (без связей): вход в
// `manageStream` и `writeReviews` — ссылка уведомления, в `newStream` — кнопка
// подменю через мост и ссылка `?start=newStream`. Корни `decideGroupJoin` и
// `reviewOutsiders` (организаторы группы студентов) — без связей и без
// исходов: вход только по ссылке уведомления, возврат — «Назад» беседы. Корень
// `reviewAlumni` (организаторы группы студентов) — без связей, вход только
// по ссылке уведомления, исход один — `mainMenu`. Совпадение
// исходов с кодом моста проверяет тест файла `bridge/bridge.const.ts`: каналу
// `ui/` запрещено выходить относительным путём за свой каталог (D-OS-7).

const ids = new UiIds(OpenSchoolUiSetDef);

/** Описание нового модуля `learning` (Ф1), достаётся по имени: пока экспорта нет, падает только тест. */
type NamedDef = {
  readonly name: string;
  readonly screens?: ReadonlyArray<{ readonly name: string }>;
  readonly stories?: ReadonlyArray<{ readonly name: string }>;
  readonly start?: { readonly name: string };
  readonly normalize?: () => {
    readonly screens: readonly string[];
    readonly leads: readonly string[];
    readonly start: string;
  };
};
const exported = (name: string): NamedDef => {
  const def = (ui as Record<string, unknown>)[name];
  if (def === undefined) throw new Error(`@u7-scl/ui не экспортирует ${name}`);
  return def as NamedDef;
};
const PROGRAM_SCREENS = [
  'streamProgram',
  'programProject',
  'programLesson',
  'programStep',
];

describe('дерево приложения `openSchoolBot`', () => {
  test('корни дерева — `exploreSchool` с цепочкой потоков, отзывов, записи и «Что дальше?», `answerInvite` с желаниями и записью, `browseCourses` с желаниями, `manageStream` и `newStream` с переходом на карточку, `decideGroupJoin`, `reviewOutsiders` и `reviewAlumni` без связей, `writeReviews` без связей, `myStudy` без связей, карточка потока ведёт в `viewProgram`', () => {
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
      'myStudy',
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
      'viewProgram',
    ]);
    const program = card?.children[3];
    expect(program?.children.map((child) => child.name)).toEqual([
      'viewStream',
    ]);
    expect(program?.children[0]?.again).toBe(true);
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
    expect(roots[9]).toMatchObject({
      id: ids.story(exported('MyStudyStoryDef') as never),
      children: [],
    });
    expect(tree.omitted()).toEqual([]);
  });
});

describe('модуль `learning`: программа модуля', () => {
  test('модуль называется `learning`, его экраны — четыре экрана программы', () => {
    const learning = exported('LearningUiModuleDef');

    expect(learning.name).toBe('learning');
    expect(learning.screens?.map((screen) => screen.name)).toEqual(
      expect.arrayContaining(PROGRAM_SCREENS),
    );
  });

  test('сторис `viewProgram` стартует с `streamProgram`, а ведёт обратно в `viewStream`', () => {
    const learning = exported('LearningUiModuleDef');
    const story = exported('ViewProgramStoryDef').normalize?.();

    expect(learning.stories?.map((s) => s.name)).toContain('viewProgram');
    expect(story?.start).toBe(StreamProgramScreenDef.name);
    expect(story?.screens).toEqual(expect.arrayContaining(PROGRAM_SCREENS));
    expect(story?.leads).toEqual(['viewStream']);
  });

  test('модуль `streams` экранов программы больше не содержит', () => {
    const names = StreamsUiModuleDef.screens.map((screen) => screen.name);

    for (const name of PROGRAM_SCREENS) expect(names).not.toContain(name);
  });

  test('сторис `viewStream` не включает экраны программы, но ведёт в `viewProgram`', () => {
    const story = ViewStreamStoryDef.normalize();

    for (const name of PROGRAM_SCREENS)
      expect(story.screens).not.toContain(name);
    expect(story.leads).toContain('viewProgram');
  });
});

describe('идентификаторы модуля `learning`', () => {
  test('четыре экрана программы живут под `openSchoolUi/learning/`', () => {
    const programScreens = {
      streamProgram: StreamProgramScreenDef,
      programProject: ProgramProjectScreenDef,
      programLesson: ProgramLessonScreenDef,
      programStep: ProgramStepScreenDef,
    };

    for (const [name, screen] of Object.entries(programScreens)) {
      expect(ids.screen(screen)).toBe(`openSchoolUi/learning/${name}`);
    }
  });

  test('сторис `viewProgram` — `openSchoolUi/learning/viewProgram`', () => {
    expect(ids.story(exported('ViewProgramStoryDef') as never)).toBe(
      'openSchoolUi/learning/viewProgram',
    );
  });
});

describe('корневая сторис `myStudy` (UI-37 в Ф1)', () => {
  test('`myStudy` — `openSchoolUi/learning/myStudy`, стартует с экрана `studyHub`', () => {
    const story = exported('MyStudyStoryDef');

    expect(ids.story(story as never)).toBe('openSchoolUi/learning/myStudy');
    expect(story.normalize?.().start).toBe('studyHub');
  });

  test('точка входа `study` есть в приложении и в списке ссылок бота', () => {
    expect(Object.keys(OpenSchoolBotUiAppDef.entries)).toContain('study');
    expect(OPEN_SCHOOL_BOT_ENTRY_POINTS.map((point) => point.entry)).toContain(
      'study',
    );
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
