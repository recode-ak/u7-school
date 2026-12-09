import { describe, expect, test } from 'bun:test';
import {
  CancelWishUcDef,
  CreateModuleWishUcDef,
  WishErrors,
} from '@u7-scl/domain/wish/contract';
import type { WishState, WishStatus } from '@u7-scl/domain/wish/testing';
import { ModuleWishScreenDef } from '@u7-scl/ui';
import { ok } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import { CoursesTestSet } from '../courses-test-set.test-kit';
import {
  MODULE_ID,
  MODULE_TITLE,
  moduleTarget,
  refuse,
  serveModule,
  serveWishes,
  subjectContext,
  USER,
  wishState,
} from '../courses-wishes.test-kit';

// Код экрана желания модуля: та же логика, что у курса, но без анкеты;
// цель желания и отмены — модуль. Правила выбора желания — тесты DQS домена.

const trace = requestTrace('r-act');

const kitOf = (wishes: WishState[] = []) => {
  const kit = new RuntimeKit(CoursesTestSet.codes());
  serveModule(kit);
  serveWishes(kit, wishes);
  return kit;
};

const openWish = (kit: RuntimeKit) =>
  kit.runtime.open(
    ModuleWishScreenDef.at({ moduleId: MODULE_ID }),
    RuntimeKit.options(subjectContext()),
  );

type Opened = Awaited<ReturnType<typeof openWish>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

const moduleWish = (status: WishStatus, extra: Partial<WishState> = {}) =>
  wishState(status, moduleTarget(), extra);

describe('желание модуля — открытие', () => {
  test('желаний нет — wish none, доступны «Хочу» и «Главное меню»', async () => {
    const kit = kitOf();
    const screen = await openWish(kit);

    expect(callsOf(kit, 'getModule').map((call) => call.input)).toEqual([
      { moduleId: MODULE_ID },
    ]);
    expect(screen.view().data).toEqual({
      title: MODULE_TITLE,
      wish: 'none',
      canWant: true,
      canResume: false,
      canCancel: false,
    });
    expect(actionNames(screen)).toEqual(['want', 'mainMenu']);
  });
});

describe('желание модуля — «Хочу»', () => {
  test('createModuleWish с модулем, перечитывание: stayed, wish expressed', async () => {
    const wishes: WishState[] = [];
    const kit = kitOf(wishes);
    kit.ucs.answer(CreateModuleWishUcDef, () => {
      wishes.push(moduleWish('expressed'));
      return ok({});
    });
    const screen = await openWish(kit);

    const outcome = await screen.act({ action: 'want', revision: 1, trace });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'createModuleWish').map((call) => call.input)).toEqual([
      { moduleId: MODULE_ID },
    ]);
    expect(screen.view().data).toMatchObject({ wish: 'expressed' });
  });

  test('гонка WISH_ALREADY_EXISTS перехвачена — stayed, существующее желание, без отказа', async () => {
    const wishes: WishState[] = [];
    const kit = kitOf(wishes);
    const screen = await openWish(kit);
    wishes.push(moduleWish('expressed'));
    kit.ucs.answer(
      CreateModuleWishUcDef,
      refuse(
        WishErrors.ALREADY_EXISTS.make({
          userId: USER,
          moduleId: MODULE_ID,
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

describe('желание модуля — «Отменить желание»', () => {
  test('сначала подтверждение, UC не вызван', async () => {
    const kit = kitOf([moduleWish('expressed')]);
    const screen = await openWish(kit);

    const asked = await screen.act({ action: 'cancel', revision: 1, trace });

    expect(asked).toMatchObject({ kind: 'confirm' });
    expect(callsOf(kit, 'cancelWish')).toEqual([]);
  });

  test('с подтверждением — cancelWish только с целью-модулем, stayed, затем «желания нет»', async () => {
    const wishes = [moduleWish('expressed')];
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
      { kind: 'module', moduleId: MODULE_ID },
    ]);
    expect(screen.view().data).toMatchObject({ wish: 'none' });
    expect(actionNames(screen)).toEqual(['want', 'mainMenu']);
  });

  test('гонка WISH_NOT_FOUND перехвачена — stayed, «желания нет», без отказа', async () => {
    const wishes = [moduleWish('expressed')];
    const kit = kitOf(wishes);
    const screen = await openWish(kit);
    wishes.length = 0;
    kit.ucs.answer(
      CancelWishUcDef,
      refuse(WishErrors.NOT_FOUND.make({ userId: USER, moduleId: MODULE_ID })),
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

describe('желание модуля — двери без параметров', () => {
  test.each([['mainMenu', { kind: 'exited', exit: 'mainMenu' }]] as const)(
    'дверь «%s» → выход',
    async (action, expected) => {
      const screen = await openWish(kitOf());

      expect(await screen.act({ action, revision: 1, trace })).toEqual(
        expected,
      );
    },
  );
});
