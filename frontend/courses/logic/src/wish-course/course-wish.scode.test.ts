import { describe, expect, test } from 'bun:test';
import { CourseErrors, GetCourseUcDef } from '@u7-scl/domain/course/contract';
import {
  CancelWishUcDef,
  CreateCourseWishUcDef,
  ListUserWishesUcDef,
  WishErrors,
} from '@u7-scl/domain/wish/contract';
import type { WishState, WishStatus } from '@u7-scl/domain/wish/testing';
import { CourseWishScreenDef } from '@u7-scl/ui';
import { CoreErrors, ok } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import { CoursesTestSet } from '../courses-test-set.test-kit';
import {
  COURSE_ID,
  COURSE_TITLE,
  courseTarget,
  OTHER_USER,
  refuse,
  serveCourse,
  serveWishes,
  subjectContext,
  USER,
  wishState,
} from '../courses-wishes.test-kit';

// Код экрана желания курса: состояние и признаки доступности — по активному
// желанию субъекта на курс, исходы UC — перечитывание (`stayed`), гонки
// `WISH_ALREADY_EXISTS` и `WISH_NOT_FOUND` перехвачены. Правила выбора
// желания — тесты DQS домена.

const trace = requestTrace('r-act');

/** Курс отвечает, желания — по `wishes` (его правят действия: перечитывание видит). */
const kitOf = (wishes: WishState[] = []) => {
  const kit = new RuntimeKit(CoursesTestSet.codes());
  serveCourse(kit);
  serveWishes(kit, wishes);
  return kit;
};

const openWish = (kit: RuntimeKit, subject: string = USER) =>
  kit.runtime.open(
    CourseWishScreenDef.at({ courseId: COURSE_ID }),
    RuntimeKit.options(subjectContext(subject)),
  );

type Opened = Awaited<ReturnType<typeof openWish>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

const course = (status: WishStatus, extra: Partial<WishState> = {}) =>
  wishState(status, courseTarget(), extra);

describe('желание курса — открытие', () => {
  test('желаний нет — wish none, доступны «Хочу» и «Главное меню»', async () => {
    const kit = kitOf();
    const screen = await openWish(kit);

    expect(callsOf(kit, 'getCourse').map((call) => call.input)).toEqual([
      { courseId: COURSE_ID },
    ]);
    expect(screen.view().data).toEqual({
      title: COURSE_TITLE,
      wish: 'none',
      canWant: true,
      canResume: false,
      canCancel: false,
    });
    expect(actionNames(screen)).toEqual(['want', 'mainMenu']);
  });

  test('expressed — можно отменить; «Хочу» скрыто', async () => {
    const screen = await openWish(kitOf([course('expressed')]));

    expect(screen.view().data).toEqual({
      title: COURSE_TITLE,
      wish: 'expressed',
      canWant: false,
      canResume: false,
      canCancel: true,
    });
    expect(actionNames(screen)).toEqual(['cancel', 'mainMenu']);
  });

  test('pending — отменить нельзя; доступны «Продолжить анкету» и «Главное меню»', async () => {
    const screen = await openWish(kitOf([course('pending')]));

    expect(screen.view().data).toEqual({
      title: COURSE_TITLE,
      wish: 'pending',
      canWant: false,
      canResume: true,
      canCancel: false,
    });
    expect(actionNames(screen)).toEqual(['questionnaire', 'mainMenu']);
  });

  test('confirmed — можно отменить', async () => {
    const screen = await openWish(kitOf([course('confirmed')]));

    expect(screen.view().data).toMatchObject({
      wish: 'confirmed',
      canCancel: true,
    });
    expect(actionNames(screen)).toEqual(['cancel', 'mainMenu']);
  });

  test('активное желание не первое в списке — состояние по активному, не по отменённому', async () => {
    const screen = await openWish(
      kitOf([course('cancelled'), course('abandoned'), course('confirmed')]),
    );

    expect(screen.view().data).toMatchObject({
      wish: 'confirmed',
      canCancel: true,
    });
  });

  test('субъект — из контекста: те же желания у одного субъекта есть, у другого нет', async () => {
    const wishes = [course('expressed', { userId: OTHER_USER })];

    const mine = await openWish(kitOf(wishes), USER);
    const theirs = await openWish(kitOf(wishes), OTHER_USER);

    expect(mine.view().data).toMatchObject({ wish: 'none' });
    expect(theirs.view().data).toMatchObject({ wish: 'expressed' });
  });

  test('отказ getCourse — экран закрыт отказом с кодом курса', async () => {
    const kit = kitOf();
    kit.ucs.answer(
      GetCourseUcDef,
      refuse(CourseErrors.NOT_FOUND.make({ courseId: COURSE_ID })),
    );

    const screen = await openWish(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'COURSE_NOT_FOUND' },
    });
  });
});

describe('желание курса — отказ чтения желаний', () => {
  test('отказ listUserWishes — экран закрыт отказом: без статуса он бессмыслен', async () => {
    const kit = kitOf();
    kit.ucs.answer(
      ListUserWishesUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await openWish(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'ACCESS_DENIED' },
    });
  });
});

describe('желание курса — «Хочу»', () => {
  test('createCourseWish с курсом, перечитывание: stayed, wish expressed', async () => {
    const wishes: WishState[] = [];
    const kit = kitOf(wishes);
    kit.ucs.answer(CreateCourseWishUcDef, () => {
      wishes.push(course('expressed'));
      return ok({ outcome: 'instant' });
    });
    const screen = await openWish(kit);

    const outcome = await screen.act({ action: 'want', revision: 1, trace });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'createCourseWish').map((call) => call.input)).toEqual([
      { courseId: COURSE_ID },
    ]);
    expect(screen.view().data).toMatchObject({ wish: 'expressed' });
  });

  test('гонка WISH_ALREADY_EXISTS перехвачена — stayed, существующее желание, без отказа', async () => {
    const wishes: WishState[] = [];
    const kit = kitOf(wishes);
    const screen = await openWish(kit);
    wishes.push(course('expressed'));
    kit.ucs.answer(
      CreateCourseWishUcDef,
      refuse(
        WishErrors.ALREADY_EXISTS.make({
          userId: USER,
          courseId: COURSE_ID,
          status: 'expressed',
        }),
      ),
    );

    const outcome = await screen.act({ action: 'want', revision: 1, trace });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toMatchObject({ wish: 'expressed' });
  });
});

describe('желание курса — «Продолжить анкету»', () => {
  test('pending — exited с выходом questionnaire и курсом', async () => {
    const screen = await openWish(kitOf([course('pending')]));

    const outcome = await screen.act({
      action: 'questionnaire',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({
      kind: 'exited',
      exit: 'questionnaire',
      data: { courseId: COURSE_ID },
    });
  });
});

describe('желание курса — «Отменить желание»', () => {
  test('без подтверждения — confirm, cancelWish не вызван', async () => {
    const kit = kitOf([course('expressed')]);
    const screen = await openWish(kit);

    const outcome = await screen.act({ action: 'cancel', revision: 1, trace });

    expect(outcome).toMatchObject({ kind: 'confirm' });
    expect(callsOf(kit, 'cancelWish')).toEqual([]);
  });

  test('с подтверждением — cancelWish только с целью-курсом, stayed, затем «желания нет»', async () => {
    const wishes = [course('confirmed')];
    const kit = kitOf(wishes);
    kit.ucs.answer(CancelWishUcDef, () => {
      wishes.length = 0;
      return ok({});
    });
    const screen = await openWish(kit);

    const outcome = await screen.act({
      action: 'cancel',
      revision: 1,
      confirmed: true,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'cancelWish').map((call) => call.input)).toEqual([
      { kind: 'course', courseId: COURSE_ID },
    ]);
    expect(screen.view().data).toMatchObject({ wish: 'none' });
    expect(actionNames(screen)).toEqual(['want', 'mainMenu']);
  });

  test('гонка WISH_NOT_FOUND перехвачена — stayed, «желания нет», без отказа', async () => {
    const wishes = [course('expressed')];
    const kit = kitOf(wishes);
    const screen = await openWish(kit);
    wishes.length = 0;
    kit.ucs.answer(
      CancelWishUcDef,
      refuse(WishErrors.NOT_FOUND.make({ userId: USER, courseId: COURSE_ID })),
    );

    const outcome = await screen.act({
      action: 'cancel',
      revision: 1,
      confirmed: true,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toMatchObject({ wish: 'none' });
  });
});

describe('желание курса — «Главное меню»', () => {
  test('exited с выходом mainMenu', async () => {
    const screen = await openWish(kitOf());

    const outcome = await screen.act({
      action: 'mainMenu',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'exited', exit: 'mainMenu' });
  });
});
