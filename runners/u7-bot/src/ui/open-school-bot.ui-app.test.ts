import { describe, expect, test } from 'bun:test';
import {
  DecideGroupJoinStoryDef,
  ExploreSchoolStoryDef,
  LearningUiModuleDef,
  ManageStreamStoryDef,
  MyStudyStoryDef,
  NewStreamStoryDef,
  OpenSchoolUiSetDef,
  ProgramLessonScreenDef,
  ProgramProjectScreenDef,
  ProgramStepScreenDef,
  ReviewAlumniStoryDef,
  ReviewOutsidersStoryDef,
  SchoolHubScreenDef,
  StepDoneScreenDef,
  StreamProgramScreenDef,
  StudyHubScreenDef,
  ViewProgramStoryDef,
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
// по ссылке уведомления, исход один — `mainMenu`. Корень `myStudy` — вход
// кнопкой меню «🎓 Моя учёба» старого механизма и выходом `study` экрана
// «Вы записаны»: переходом беседы она не открывается и в связях другой сторис
// не стоит. Совпадение
// исходов с кодом моста проверяет тест файла `bridge/bridge.const.ts`: каналу
// `ui/` запрещено выходить относительным путём за свой каталог (D-OS-7).

const ids = new UiIds(OpenSchoolUiSetDef);

describe('дерево приложения `openSchoolBot`', () => {
  test('корни дерева — `exploreSchool` с цепочкой потоков, отзывов, записи и «Что дальше?», `answerInvite` с желаниями и записью, `browseCourses` с желаниями, `manageStream` и `newStream` с переходом на карточку, `decideGroupJoin`, `reviewOutsiders` и `reviewAlumni` без связей, `writeReviews` без связей, `myStudy` без входящих переходов, карточка потока ведёт в `viewProgram`', () => {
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
    const study = roots[9];
    expect(study?.id).toBe(ids.story(MyStudyStoryDef));
    expect(study?.children.map((child) => child.name)).toEqual([
      'viewStream',
      'browseStreams',
    ]);
    expect(tree.omitted()).toEqual([]);
  });
});

describe('модуль `learning`', () => {
  test('состав: экраны чтения программы, сторис `viewProgram` и `myStudy`, `viewProgram` ведёт в `viewStream`, `myStudy` — в `viewStream` и `browseStreams`, вход `study`', () => {
    const programScreens = {
      streamProgram: StreamProgramScreenDef,
      programProject: ProgramProjectScreenDef,
      programLesson: ProgramLessonScreenDef,
      programStep: ProgramStepScreenDef,
    };

    expect(LearningUiModuleDef.name).toBe('learning');
    expect(LearningUiModuleDef.screens.map((screen) => screen.name)).toEqual(
      expect.arrayContaining(Object.keys(programScreens)),
    );
    for (const [name, screen] of Object.entries(programScreens)) {
      expect(ids.screen(screen)).toBe(`openSchoolUi/learning/${name}`);
    }
    expect(LearningUiModuleDef.stories.map((story) => story.name)).toEqual(
      expect.arrayContaining(['viewProgram', 'myStudy']),
    );
    expect(ids.story(ViewProgramStoryDef)).toBe(
      'openSchoolUi/learning/viewProgram',
    );
    const program = ViewProgramStoryDef.normalize();
    expect(program.start).toBe(StreamProgramScreenDef.name);
    expect(program.leads).toEqual(['viewStream']);
    expect(ids.story(MyStudyStoryDef)).toBe('openSchoolUi/learning/myStudy');
    expect(MyStudyStoryDef.normalize().start).toBe('studyHub');
    expect(MyStudyStoryDef.normalize().leads).toEqual([
      'viewStream',
      'browseStreams',
    ]);
    expect(Object.keys(MyStudyStoryDef.outcomes)).toEqual(['mainMenu']);
    expect(Object.keys(OpenSchoolBotUiAppDef.entries)).toContain('study');
    expect(OPEN_SCHOOL_BOT_ENTRY_POINTS.map((point) => point.entry)).toContain(
      'study',
    );
  });
});

describe('точка входа `study`: ссылка и команда /study', () => {
  test('у `study` две точки — ссылка `?start=study` и команда `/study` (пространства раздельны, TG-03)', () => {
    const points = OPEN_SCHOOL_BOT_ENTRY_POINTS.filter(
      (point) => point.entry === 'study',
    );

    expect(points).toEqual([
      { entry: 'study', via: 'link', key: 'study' },
      { entry: 'study', via: 'command', key: 'study' },
    ]);
  });

  test('вход `study` открывает хаб «Моя учёба» и называет `/study` в описании', () => {
    const entry = OpenSchoolBotUiAppDef.entries.study;

    expect(entry?.address).toEqual(StudyHubScreenDef.at({}));
    expect(entry?.description).toContain('/study');
  });
});

describe('модуль `learning`: уведомления занятия', () => {
  const NAMES = ['sessionReminder', 'sessionTimedOut'];

  test('модуль несёт два уведомления занятия — `sessionReminder` и `sessionTimedOut`', () => {
    expect(
      (LearningUiModuleDef.notifications ?? []).map((note) => note.name),
    ).toEqual(NAMES);
  });

  test('приложение доставляет оба уведомления занятия', () => {
    const names = OpenSchoolBotUiAppDef.notifications.map((note) => note.name);

    expect(names).toEqual(expect.arrayContaining(NAMES));
  });
});

describe('модуль `learning`: хаб учёбы и общие экраны программы', () => {
  const SHARED = [
    'streamProgram',
    'programProject',
    'programLesson',
    'programStep',
    'stepDone',
  ];

  test('`studyHub` — экран модуля с id `openSchoolUi/learning/studyHub`; модуль — семь экранов', () => {
    expect(ids.screen(StudyHubScreenDef)).toBe(
      'openSchoolUi/learning/studyHub',
    );
    expect(LearningUiModuleDef.screens.map((screen) => screen.name)).toEqual(
      expect.arrayContaining(['studyHub', 'studyProgress', ...SHARED]),
    );
    expect(LearningUiModuleDef.screens).toHaveLength(7);
  });

  test('пять экранов программы входят и в `viewProgram`, и в `myStudy`: «Продолжить» ведёт на карточку шага в одно нажатие', () => {
    const names = (story: { screens: readonly { name: string }[] }) =>
      story.screens.map((screen) => screen.name);

    expect(names(ViewProgramStoryDef)).toEqual(expect.arrayContaining(SHARED));
    expect(names(MyStudyStoryDef)).toEqual(
      expect.arrayContaining(['studyHub', 'studyProgress', ...SHARED]),
    );
    expect(names(MyStudyStoryDef)).toHaveLength(7);
  });
});

describe('модуль `learning`: экран «шаг завершён»', () => {
  test('`stepDone` — экран модуля, входит в сторис `viewProgram` вместе с карточкой шага', () => {
    expect(ids.screen(StepDoneScreenDef)).toBe(
      'openSchoolUi/learning/stepDone',
    );
    expect(LearningUiModuleDef.screens.map((screen) => screen.name)).toContain(
      'stepDone',
    );
    expect(ViewProgramStoryDef.screens.map((screen) => screen.name)).toEqual(
      expect.arrayContaining(['programStep', 'stepDone']),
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
