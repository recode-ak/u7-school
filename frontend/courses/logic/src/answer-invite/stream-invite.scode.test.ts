import { describe, expect, test } from 'bun:test';
import { CourseErrors, GetCourseUcDef } from '@u7-scl/domain/course/contract';
import {
  GetStreamUcDef,
  StreamErrors,
  type StreamWithRights,
} from '@u7-scl/domain/stream/contract';
import {
  GetUsersByIdsUcDef,
  type UserView,
} from '@u7-scl/domain/user/contract';
import { ListUserWishesUcDef } from '@u7-scl/domain/wish/contract';
import type { WishState } from '@u7-scl/domain/wish/testing';
import { ProfilePerson } from '@u7-scl/fe-app';
import { StreamInviteScreenDef } from '@u7-scl/ui';
import { CoreErrors, ok } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  MENTOR_ID,
  START,
  STREAM_ID,
  STREAM_TITLE,
  streamOf,
  userOf,
} from '../courses-invites.test-kit';
import { COMMUNITY_URL, CoursesTestSet } from '../courses-test-set.test-kit';
import {
  COURSE_ID,
  COURSE_TITLE,
  courseTarget,
  MODULE_ID,
  MODULE_TITLE,
  moduleTarget,
  OTHER_USER,
  refuse,
  serveCourse,
  serveModule,
  serveWishes,
  subjectContext,
  USER,
  wishState,
} from '../courses-wishes.test-kit';

// Код экрана приглашения: данные читаются при открытии (поток, цель, ментор,
// желания субъекта), «Записаться» — переход на экран записи беседы со счётчиком
// попыток 0, «Отменить желание» — переход на экран желания своей цели, виден
// при активном желании. Транзит
// рантайма (`moved`, вид отказа) проверен модулем один раз; здесь — ветки кода.

const trace = requestTrace('r-act');

type Options = {
  readonly stream?: Partial<StreamWithRights>;
  /** Профили по `getUsersByIds`; по умолчанию — ментор с ником. */
  readonly users?: readonly UserView[];
  readonly wishes?: WishState[];
};

/** Поток, цель, профили и желания отвечают; отдельные ответы тест заменяет через `kit.ucs`. */
const kitOf = ({ stream, users = [userOf()], wishes = [] }: Options = {}) => {
  const kit = new RuntimeKit(CoursesTestSet.codes());
  kit.ucs.answer(GetStreamUcDef, ok(streamOf(stream)));
  kit.ucs.answer(GetUsersByIdsUcDef, ok([...users]));
  serveCourse(kit);
  serveModule(kit);
  serveWishes(kit, wishes);
  return kit;
};

const courseAddress = StreamInviteScreenDef.at({
  streamId: STREAM_ID,
  kind: 'course',
  targetId: COURSE_ID,
});

const moduleAddress = StreamInviteScreenDef.at({
  streamId: STREAM_ID,
  kind: 'module',
  targetId: MODULE_ID,
});

const open = (kit: RuntimeKit, address = courseAddress, subject = USER) =>
  kit.runtime.open(address, RuntimeKit.options(subjectContext(subject)));

type Opened = Awaited<ReturnType<typeof open>>;

const actionOf = (screen: Opened, name: string) =>
  screen.view().actions.find((action) => action.name === name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

const course = (extra: Partial<WishState> = {}) =>
  wishState('expressed', courseTarget(), extra);

describe('приглашение — данные', () => {
  test('курс: цель, поток, старт, ключ, набор и ментор (поля показа и адрес сообщества); модуль не читается', async () => {
    const kit = kitOf({ wishes: [course()] });

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      kind: 'course',
      title: COURSE_TITLE,
      stream: STREAM_TITLE,
      start: START,
      requiresEnrollmentKey: true,
      isEnrolling: true,
      acceptsEntry: true,
      mentor: {
        person: ProfilePerson.of(userOf()),
        communityUrl: COMMUNITY_URL,
      },
      canCancel: true,
    });
    expect(callsOf(kit, 'getStream').map((call) => call.input)).toEqual([
      { streamId: STREAM_ID },
    ]);
    expect(callsOf(kit, 'getCourse').map((call) => call.input)).toEqual([
      { courseId: COURSE_ID },
    ]);
    expect(callsOf(kit, 'getUsersByIds').map((call) => call.input)).toEqual([
      { userIds: [MENTOR_ID] },
    ]);
    expect(callsOf(kit, 'getModule')).toEqual([]);
  });

  test('модуль: название модуля, ключа нет; курс не читается', async () => {
    const kit = kitOf({ stream: { requiresEnrollmentKey: false } });

    const screen = await open(kit, moduleAddress);

    expect(screen.view().data).toStrictEqual({
      kind: 'module',
      title: MODULE_TITLE,
      stream: STREAM_TITLE,
      start: START,
      requiresEnrollmentKey: false,
      isEnrolling: true,
      acceptsEntry: true,
      mentor: {
        person: ProfilePerson.of(userOf()),
        communityUrl: COMMUNITY_URL,
      },
      canCancel: false,
    });
    expect(callsOf(kit, 'getModule').map((call) => call.input)).toEqual([
      { moduleId: MODULE_ID },
    ]);
    expect(callsOf(kit, 'getCourse')).toEqual([]);
  });

  test('профиля ментора нет (пустой ответ) — данные без `mentor`, экран открыт', async () => {
    const screen = await open(kitOf({ users: [] }));

    expect(screen.view().status).toBe('ready');
    expect('mentor' in (screen.view().data as object)).toBe(false);
  });

  test('отказ чтения профиля ментора — данные без `mentor`, экран открыт', async () => {
    const kit = kitOf();
    kit.ucs.answer(
      GetUsersByIdsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect('mentor' in (screen.view().data as object)).toBe(false);
  });
});

describe('приглашение — отказ чтения', () => {
  test('отказ getStream — экран закрыт отказом с кодом потока', async () => {
    const kit = kitOf();
    kit.ucs.answer(
      GetStreamUcDef,
      refuse(StreamErrors.NOT_FOUND.make({ streamId: STREAM_ID })),
    );

    const screen = await open(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STREAM_NOT_FOUND' },
    });
  });

  test('отказ чтения цели — экран закрыт отказом с кодом курса', async () => {
    const kit = kitOf();
    kit.ucs.answer(
      GetCourseUcDef,
      refuse(CourseErrors.NOT_FOUND.make({ courseId: COURSE_ID })),
    );

    const screen = await open(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'COURSE_NOT_FOUND' },
    });
  });

  test('отказ listUserWishes — экран закрыт отказом: без желаний нельзя решить про отмену', async () => {
    const kit = kitOf();
    kit.ucs.answer(
      ListUserWishesUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'ACCESS_DENIED' },
    });
  });
});

describe('приглашение — «Записаться»', () => {
  test('набор идёт — доступно; нажатие — переход на экран записи с одним потоком в адресе', async () => {
    const screen = await open(kitOf());

    expect(actionOf(screen, 'enroll')?.availability).toEqual({
      kind: 'available',
    });
    const outcome = await screen.act({ action: 'enroll', revision: 1, trace });

    expect(outcome).toEqual({
      kind: 'moved',
      address: {
        screen: expect.stringMatching(/\/streamEnroll$/),
        params: { streamId: STREAM_ID },
      },
    });
  });

  test('поток идёт (вход заявкой) — «Записаться» доступна, текста «набор закрыт» нет; переход на экран записи', async () => {
    const screen = await open(
      kitOf({ stream: { status: 'active', isEnrolling: false } }),
    );

    expect(screen.view().data).toMatchObject({
      isEnrolling: false,
      acceptsEntry: true,
    });
    expect(actionOf(screen, 'enroll')?.availability).toEqual({
      kind: 'available',
    });
    expect(JSON.stringify(screen.view())).not.toContain(
      'Набор на поток закрыт',
    );
    const outcome = await screen.act({ action: 'enroll', revision: 1, trace });
    expect(outcome).toMatchObject({
      kind: 'moved',
      address: { params: { streamId: STREAM_ID } },
    });
  });

  test.each(['completed', 'archived'] as const)(
    'поток %s (acceptsEntry false) — отключено с причиной, как раньше',
    async (status) => {
      const screen = await open(
        kitOf({ stream: { status, isEnrolling: false, acceptsEntry: false } }),
      );

      expect(actionOf(screen, 'enroll')?.availability).toEqual({
        kind: 'disabled',
        text: 'Набор на поток закрыт',
      });
    },
  );
});

describe('приглашение — «Отменить желание»', () => {
  test('желание на курс — доступно, переход на экран желания курса', async () => {
    const screen = await open(kitOf({ wishes: [course()] }));

    expect(actionOf(screen, 'cancelWish')?.availability).toEqual({
      kind: 'available',
    });
    const outcome = await screen.act({
      action: 'cancelWish',
      revision: 1,
      trace,
    });

    expect(outcome).toMatchObject({
      kind: 'moved',
      address: {
        screen: expect.stringMatching(/\/courseWish$/),
        params: { courseId: COURSE_ID },
      },
    });
  });

  test('желание на модуль — переход на экран желания модуля', async () => {
    const screen = await open(
      kitOf({ wishes: [wishState('expressed', moduleTarget())] }),
      moduleAddress,
    );

    const outcome = await screen.act({
      action: 'cancelWish',
      revision: 1,
      trace,
    });

    expect(outcome).toMatchObject({
      kind: 'moved',
      address: {
        screen: expect.stringMatching(/\/moduleWish$/),
        params: { moduleId: MODULE_ID },
      },
    });
  });

  test('активного желания у субъекта нет (своё отменено, активное — чужое) — действие скрыто', async () => {
    const screen = await open(
      kitOf({
        wishes: [
          course({ status: 'cancelled' }),
          course({ userId: OTHER_USER }),
        ],
      }),
    );

    expect(actionOf(screen, 'cancelWish')).toBeUndefined();
    expect(screen.view().data).toMatchObject({ canCancel: false });
  });
});

describe('приглашение — «Главное меню»', () => {
  test('выход mainMenu', async () => {
    const screen = await open(kitOf());

    const outcome = await screen.act({
      action: 'mainMenu',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'exited', exit: 'mainMenu' });
  });
});
