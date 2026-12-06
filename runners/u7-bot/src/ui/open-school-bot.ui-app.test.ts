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
  StudyProgressScreenDef,
  ViewProgramStoryDef,
  WriteReviewsStoryDef,
} from '@u7-scl/ui';
import { StoryTree, UiIds } from 'dmg-ui';
import * as v from 'valibot';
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

/** Сторис `viewStudentProgress` модуля `learning`: общий экран прогресса студента. */
const viewStudentProgress = () => {
  const story = LearningUiModuleDef.stories.find(
    (item) => item.name === 'viewStudentProgress',
  );
  if (story === undefined)
    throw new Error('в learning нет viewStudentProgress');
  return story;
};

describe('дерево приложения `openSchoolBot`', () => {
  test('корни дерева — `exploreSchool` с цепочкой потоков, отзывов, записи и «Что дальше?», `answerInvite` с желаниями и записью, `browseCourses` с желаниями, `manageStream` и `newStream` с переходом на карточку, `decideGroupJoin`, `reviewOutsiders` и `reviewAlumni` без связей, `writeReviews` без связей, `myStudy` без входящих переходов (ведёт в `viewStream`, `browseStreams` и `viewStudentProgress`), карточка потока ведёт в `viewProgram` и `viewStreamStudents`, список студентов — в `viewStudentProgress` и обратно в `viewStream`; повтор `viewStudentProgress` под `myStudy` — без потомков', () => {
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
      'viewStreamStudents',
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
    const list = card?.children[4];
    expect(list?.children.map((child) => child.name)).toEqual([
      'viewStudentProgress',
      'viewStream',
    ]);
    expect(list?.children[0]?.again).toBe(false);
    expect(list?.children[0]?.children.map((child) => child.name)).toEqual([
      'viewStream',
    ]);
    expect(list?.children[1]?.again).toBe(true);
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
      'viewStudentProgress',
    ]);
    const studentProgress = study?.children[2];
    expect(studentProgress?.id).toBe(ids.story(viewStudentProgress()));
    expect(studentProgress?.again).toBe(true);
    expect(studentProgress?.children).toEqual([]);
    expect(tree.omitted()).toEqual([]);
  });
});

describe('модуль `learning`', () => {
  test('состав: экраны чтения программы, сторис `viewProgram` и `myStudy`, `viewProgram` ведёт в `viewStream`, `myStudy` — в `viewStream`, `browseStreams` и `viewStudentProgress`, вход `study`', () => {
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
      expect.arrayContaining(['viewProgram', 'myStudy', 'viewStudentProgress']),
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
      'viewStudentProgress',
    ]);
    expect(Object.keys(OpenSchoolBotUiAppDef.entries)).toContain('study');
    expect(OPEN_SCHOOL_BOT_ENTRY_POINTS.map((point) => point.entry)).toContain(
      'study',
    );
  });
});

describe('точка входа `study`: ссылка и команда /study', () => {
  test('вход `study` открывает хаб «Моя учёба» и называет `/study` в описании', () => {
    const entry = OpenSchoolBotUiAppDef.entries.study;

    expect(entry?.address).toEqual(StudyHubScreenDef.at({}));
    expect(entry?.description).toContain('/study');
  });
});

describe('модуль `learning`: хаб учёбы и общие экраны программы', () => {
  const SHARED = [
    'streamProgram',
    'programProject',
    'programLesson',
    'programStep',
  ];
  const STUDY = ['studyHub', 'studyProgress', 'studyStep', 'stepDone'];

  test('`studyHub` — экран модуля с id `openSchoolUi/learning/studyHub`; модуль — восемь экранов и два уведомления занятия', () => {
    expect(ids.screen(StudyHubScreenDef)).toBe(
      'openSchoolUi/learning/studyHub',
    );
    expect(LearningUiModuleDef.screens.map((screen) => screen.name)).toEqual(
      expect.arrayContaining([...STUDY, ...SHARED]),
    );
    expect(LearningUiModuleDef.screens).toHaveLength(8);
    const notes = (LearningUiModuleDef.notifications ?? []).map(
      (note) => note.name,
    );
    expect(notes).toEqual(['sessionReminder', 'sessionTimedOut']);
    expect(
      OpenSchoolBotUiAppDef.notifications.map((note) => note.name),
    ).toEqual(expect.arrayContaining(notes));
  });

  test('четыре экрана программы (чтение) входят и в `viewProgram`, и в `myStudy`; шаг занятия и «шаг завершён» — только в `myStudy`', () => {
    const names = (story: { screens: readonly { name: string }[] }) =>
      story.screens.map((screen) => screen.name);

    expect(names(ViewProgramStoryDef)).toEqual(SHARED);
    expect(names(MyStudyStoryDef)).toEqual(
      expect.arrayContaining([...STUDY, ...SHARED]),
    );
    expect(names(MyStudyStoryDef)).toHaveLength(8);
  });
});

describe('модуль `learning`: экран «шаг завершён»', () => {
  test('`stepDone` — экран модуля, входит в сторис `myStudy` вместе с шагом занятия', () => {
    expect(ids.screen(StepDoneScreenDef)).toBe(
      'openSchoolUi/learning/stepDone',
    );
    expect(LearningUiModuleDef.screens.map((screen) => screen.name)).toContain(
      'stepDone',
    );
    expect(MyStudyStoryDef.screens.map((screen) => screen.name)).toEqual(
      expect.arrayContaining(['studyStep', 'stepDone']),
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

describe('модуль `learning`: общий экран прогресса студента', () => {
  test('адрес — строго запись студента `{ studentId }`: старый адрес с потоком не принимается', () => {
    const studentId = '00000000-0000-4000-8000-0000000e0001';
    const streamId = '00000000-0000-4000-8000-0000000b0001';

    expect(v.is(StudyProgressScreenDef.params, { studentId })).toBe(true);
    expect(v.is(StudyProgressScreenDef.params, { streamId })).toBe(false);
    expect(v.is(StudyProgressScreenDef.params, { studentId, streamId })).toBe(
      false,
    );
  });
});
