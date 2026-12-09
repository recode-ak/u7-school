import { describe, expect, test } from 'bun:test';
import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import { GetUserReviewStatsUcDef } from '@u7-scl/domain/peer-review/contract';
import {
  GetUserStudyUcDef,
  ListStreamsUcDef,
} from '@u7-scl/domain/stream/contract';
import { GetUserUcDef, UserErrors } from '@u7-scl/domain/user/contract';
import { ProfileScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import { COMMUNITY_URL } from '../profile-test-set.test-kit';
import {
  movedTo,
  OWNER,
  type ProfileData,
  ProfileWorld,
  personOf,
  refuse,
  studyRow,
  subjectContext,
  VIEWER,
} from '../profile-world.test-kit';

// Код экрана «Профиль»: цель — `userId` из адреса, без него — сам человек;
// «свой» — цель совпала с субъектом (явный свой `userId` тоже свой). Данные
// от «свой» не зависят: строки одинаковы для владельца и чужого, различаются
// только признак `owner` и кнопки: у владельца «Имя» и «Настройки», окна и
// «Отзывы» — у всех, окна по достижениям, «Отзывы» по известному числу;
// «Написать» — только чужому, отключена при `blocked` (сам признак решает
// `DirectChannelGate`). Кроме записи человека все чтения декоративны: отказ
// скрывает свою строку или достижение, экран открыт. Карточка не зовёт
// тяжёлое лишний раз: сводка учёбы читается один раз, «веду потоки» берётся
// из `listStreams`, а не из `getUserMentoring`. Правило имени, пояс и сами
// чтения — тесты домена и настроек; тексты — `profile.view.test.ts`.

const trace = requestTrace('r-act');

/** День регистрации человека в записи — не тот, что у мира по умолчанию. */
const REGISTERED_AT = Date.UTC(2026, 2, 3, 12);

const open = (kit: RuntimeKit, subject: string, userId?: string) =>
  kit.runtime.open(
    ProfileScreenDef.at(userId === undefined ? {} : { userId }),
    RuntimeKit.options(subjectContext(subject)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const dataOf = (screen: Opened) => screen.view().data as ProfileData;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

/** Мир, где у человека есть всё, из чего складываются достижения и отзывы. */
const fullWorld = () =>
  new ProfileWorld()
    .withStudy([studyRow(1)])
    .withReviews(5)
    .withMentoredStreams(1)
    .withCourses(1)
    .withModules(1);

describe('профиль — чья карточка и чьи действия', () => {
  test.each([
    ['без userId — свой профиль', OWNER, undefined, true],
    ['userId — свой же: тоже свой', OWNER, OWNER, true],
    ['userId — чужой', VIEWER, OWNER, false],
  ] as const)(
    '%s: owner=%p, запись читается по цели',
    async (_title, subject, userId, owner) => {
      const kit = new ProfileWorld().kit();

      const screen = await open(kit, subject, userId);

      expect(dataOf(screen).owner).toBe(owner);
      expect(callsOf(kit, 'getUser').map((call) => call.input)).toEqual([
        { uuid: OWNER },
      ]);
    },
  );

  test.each([
    [
      'владелец, ни учёбы, ни достижений: правки и «Отзывы мне»',
      OWNER,
      undefined,
    ],
    ['чужой, ни учёбы, ни достижений: «Написать» и «Отзывы»', VIEWER, OWNER],
  ] as const)('%s', async (_title, subject, userId) => {
    const screen = await open(new ProfileWorld().kit(), subject, userId);

    expect(actionNames(screen).sort()).toEqual(
      subject === OWNER
        ? ['myReviews', 'rename', 'settings']
        : ['message', 'reviews'],
    );
  });

  test.each([
    ['нет достижений', new ProfileWorld(), []],
    ['только студент', new ProfileWorld().withStudy([studyRow(1)]), ['study']],
    [
      'студент, ментор и автор',
      fullWorld(),
      ['authoring', 'mentoring', 'study'],
    ],
  ] as const)(
    'окна по достижениям — %s: кнопки окон у владельца и у чужого одни и те же',
    async (_title, world, windows) => {
      const own = await open(world.kit(), OWNER);
      const other = await open(world.kit(), VIEWER, OWNER);

      const windowsOf = (screen: Opened) =>
        actionNames(screen)
          .filter((name) => ['study', 'mentoring', 'authoring'].includes(name))
          .sort();
      expect(windowsOf(own)).toEqual([...windows]);
      expect(windowsOf(other)).toEqual([...windows]);
    },
  );

  test.each([
    [
      'владельцу — «Отзывы мне» и при нуле отзывов',
      OWNER,
      undefined,
      0,
      'myReviews',
    ],
    ['чужому — «Отзывы» и при нуле отзывов', VIEWER, OWNER, 0, 'reviews'],
  ] as const)('%s', async (_title, subject, userId, received, shown) => {
    const kit = new ProfileWorld().withReviews(received).kit();

    const names = actionNames(await open(kit, subject, userId));

    expect(
      names.filter((name) => ['myReviews', 'reviews'].includes(name)),
    ).toEqual([shown]);
  });

  test.each([
    ['владельцу', OWNER, undefined],
    ['чужому', VIEWER, OWNER],
  ] as const)(
    'число отзывов неизвестно (getUserReviewStats отказал) — %s ни одной кнопки отзывов',
    async (_title, subject, userId) => {
      const kit = new ProfileWorld().kit();
      kit.ucs.answer(
        GetUserReviewStatsUcDef,
        refuse(CoreErrors.SERVER_INTERNAL.make()),
      );

      const names = actionNames(await open(kit, subject, userId));

      expect(names).not.toContain('myReviews');
      expect(names).not.toContain('reviews');
    },
  );

  test.each([
    ['study', 'profileStudy'],
    ['mentoring', 'profileMentoring'],
    ['authoring', 'profileAuthoring'],
  ] as const)(
    'окно «%s» — переход на %s с userId человека карточки',
    async (action, screenName) => {
      const screen = await open(fullWorld().kit(), VIEWER, OWNER);

      const outcome = await screen.act({ action, revision: 1, trace });

      expect(outcome).toEqual(movedTo(screenName, { userId: OWNER }));
    },
  );

  test('«Отзывы мне» — переход на profileReviews на первую страницу без userId', async () => {
    const screen = await open(new ProfileWorld().kit(), OWNER);

    const outcome = await screen.act({
      action: 'myReviews',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('profileReviews', { page: 0 }));
  });

  test('«Отзывы» чужого — переход на profileReviews с userId человека карточки, страница первая', async () => {
    const screen = await open(new ProfileWorld().kit(), VIEWER, OWNER);

    const outcome = await screen.act({ action: 'reviews', revision: 1, trace });

    expect(outcome).toEqual(
      movedTo('profileReviews', { userId: OWNER, page: 0 }),
    );
  });

  test('строки одинаковы: данные владельца и чужого равны по всем полям, кроме owner', async () => {
    const own = await open(fullWorld().kit(), OWNER);
    const other = await open(fullWorld().kit(), VIEWER, OWNER);

    expect({ ...dataOf(own), owner: false }).toEqual(dataOf(other));
  });
});

describe('профиль — «Написать»', () => {
  const messageAction = (screen: Opened) =>
    screen.view().actions.find((action) => action.name === 'message');

  test('чужой, адресат закрыл бота (blocked) — кнопка отключена', async () => {
    const kit = new ProfileWorld()
      .withPerson({ directChannel: 'blocked' })
      .kit();

    const screen = await open(kit, VIEWER, OWNER);

    expect(messageAction(screen)?.availability).toMatchObject({
      kind: 'disabled',
    });
  });

  test('переход — на форму profileMessage с toUserId человека карточки', async () => {
    const screen = await open(new ProfileWorld().kit(), VIEWER, OWNER);

    const outcome = await screen.act({ action: 'message', revision: 1, trace });

    expect(outcome).toEqual(movedTo('profileMessage', { toUserId: OWNER }));
  });
});

describe('профиль — данные', () => {
  const STUDIES = [
    studyRow(1, { status: 'active' }),
    studyRow(2, { status: 'abandoned', cause: 'voluntary' }),
    studyRow(3, { status: 'advanced' }),
    studyRow(4, { status: 'enrolled' }),
  ];
  const ROWS: ProfileData['studies']['rows'] = [
    { title: 'Поток 1', status: 'active' },
    { title: 'Поток 2', status: 'abandoned', cause: 'voluntary' },
    { title: 'Поток 3', status: 'advanced' },
  ];

  test.each([
    [0, 0, 0],
    [3, 3, 0],
    [4, 3, 1],
  ] as const)(
    'потоков %p: строк %p, «ещё» %p — порядок как у getUserStudy',
    async (count, shown, more) => {
      const kit = new ProfileWorld().withStudy(STUDIES.slice(0, count)).kit();

      const screen = await open(kit, OWNER);

      expect(dataOf(screen).studies).toEqual({
        rows: ROWS.slice(0, shown),
        more,
      });
    },
  );

  test('отзывы — из счётчика, дата — из записи человека, группа — из данных сборки', async () => {
    const kit = new ProfileWorld()
      .withPerson({ createdAt: REGISTERED_AT })
      .withReviews(7)
      .kit();

    const data = dataOf(await open(kit, OWNER));

    expect(data.reviewsReceived).toBe(7);
    expect(data.createdAt).toBe(REGISTERED_AT);
    expect(data.communityUrl).toBe(COMMUNITY_URL);
  });

  test('достижения — по источникам в порядке набора: студент, ментор, автор', async () => {
    const screen = await open(fullWorld().kit(), OWNER);

    expect(dataOf(screen).achievements).toEqual([
      'student',
      'mentor',
      'author',
    ]);
  });
});

describe('профиль — цена чтений', () => {
  test('шесть чтений по цели, сводка учёбы — один раз, getUserMentoring не зовётся, limit не задан', async () => {
    const kit = fullWorld().kit();

    await open(kit, VIEWER, OWNER);

    expect([...kit.ucs.names()].sort()).toEqual([
      'getUser',
      'getUserReviewStats',
      'getUserStudy',
      'listCourses',
      'listModules',
      'listStreams',
    ]);
    expect(callsOf(kit, GetUserStudyUcDef.name)[0]?.input).toStrictEqual({
      userId: OWNER,
    });
    expect(callsOf(kit, GetUserReviewStatsUcDef.name)[0]?.input).toStrictEqual({
      userId: OWNER,
    });
    expect(callsOf(kit, ListStreamsUcDef.name)[0]?.input).toStrictEqual({
      mentorId: OWNER,
    });
    expect(callsOf(kit, ListCoursesUcDef.name)[0]?.input).toStrictEqual({
      authorId: OWNER,
    });
    expect(callsOf(kit, ListModulesUcDef.name)[0]?.input).toStrictEqual({
      authorId: OWNER,
      status: 'published',
    });
  });
});

describe('профиль — отказы чтений', () => {
  test.each([
    [
      'getUserStudy',
      GetUserStudyUcDef,
      () => fullWorld(),
      (data: ProfileData) => {
        expect(data.studies).toEqual({ rows: [], more: 0 });
        expect(data.achievements).not.toContain('student');
      },
    ],
    [
      'getUserReviewStats',
      GetUserReviewStatsUcDef,
      () => fullWorld(),
      (data: ProfileData) => expect(data.reviewsReceived).toBeUndefined(),
    ],
    [
      'listStreams',
      ListStreamsUcDef,
      () => fullWorld(),
      (data: ProfileData) => expect(data.achievements).not.toContain('mentor'),
    ],
    [
      'listCourses',
      ListCoursesUcDef,
      () => new ProfileWorld().withCourses(1),
      (data: ProfileData) => expect(data.achievements).not.toContain('author'),
    ],
    [
      'listModules',
      ListModulesUcDef,
      () => new ProfileWorld().withModules(1),
      (data: ProfileData) => expect(data.achievements).not.toContain('author'),
    ],
  ] as const)(
    'отказ %s скрывает свою строку: экран открыт, дефекта нет',
    async (_name, def, world, hidden) => {
      const kit = world().kit();
      kit.ucs.answer(def, refuse(CoreErrors.SERVER_INTERNAL.make()));

      const screen = await open(kit, OWNER);

      expect(screen.view().status).toBe('ready');
      expect(dataOf(screen).person.name).toBe(personOf().name);
      hidden(dataOf(screen));
      expect(kit.faults).toEqual([]);
    },
  );

  test('человека нет (getUser: USER_NOT_FOUND) — отказ экрана', async () => {
    const kit = new ProfileWorld().kit();
    kit.ucs.answer(
      GetUserUcDef,
      refuse(UserErrors.NOT_FOUND.make({ uuid: OWNER })),
    );

    const screen = await open(kit, VIEWER, OWNER);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'USER_NOT_FOUND' },
    });
  });
});

describe('профиль — форма имени', () => {
  const rename = (screen: Opened, name: string) =>
    screen.act({ action: 'rename', input: { name }, revision: 1, trace });

  test('непригодное имя — замечание у поля name, UC не зван', async () => {
    const kit = new ProfileWorld().kit();
    const screen = await open(kit, OWNER);

    const outcome = await rename(screen, '.');

    expect(outcome).toMatchObject({
      kind: 'rejected',
      issues: [{ field: 'name' }],
    });
    expect(callsOf(kit, 'renameUser')).toEqual([]);
  });

  test('пригодное имя — выход renamed, UC вызван с { name }', async () => {
    const kit = new ProfileWorld().kit();
    const screen = await open(kit, OWNER);

    const outcome = await rename(screen, 'Марина Иванова');

    expect(outcome).toEqual({ kind: 'exited', exit: 'renamed' });
    expect(callsOf(kit, 'renameUser').map((call) => call.input)).toEqual([
      { name: 'Марина Иванова' },
    ]);
  });
});

describe('профиль — переход в настройки', () => {
  test('«Настройки» — переход на экран настроек', async () => {
    const screen = await open(new ProfileWorld().kit(), OWNER);

    const outcome = await screen.act({
      action: 'settings',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('profileSettings', {}));
  });
});
