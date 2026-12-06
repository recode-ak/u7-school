import { describe, expect, mock, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import { userSubject } from '@u7-scl/domain/user/testing';
import { GuestCaller, UserCaller } from 'dmg-core';
import { TransitionBridge } from './bridge/transition-bridge';
import { U7BotController } from './core/u7-bot-controller';
import type { U7BotUiStory } from './core/u7-bot-ui-story';
import { createUiApp, type UiAppSource } from './create-ui-app';

/** Мост-контроллеры одной сборки моста: школа, потоки, курсы, отзывы, учёба, менторинг. */
const bridgeControllers = () => {
  const bridge = new TransitionBridge();
  return {
    schoolController: bridge.schoolController,
    streamController: bridge.streamController,
    courseController: bridge.courseController,
    peerReviewController: bridge.peerReviewController,
    learningController: bridge.learningController,
    mentorController: bridge.mentorController,
  };
};

const BOT_ADMIN_UUID = '99999999-9999-4999-8999-999999999999';
const MENTOR_UUID = '55555555-5555-4555-8555-555555555555';

const admin = userSubject({
  uuid: BOT_ADMIN_UUID,
  name: 'Admin',
  telegramId: 999,
  roles: ['ADMIN'],
});
/**
 * Приложение на моках: `callers.resolveByTelegramId` (555 — ментор, прочие —
 * гость), `callers.resolve` знает только
 * админа бота. Разбор `getUserByTelegramId` от `SystemCaller` проверяет тест
 * резолвера приложения.
 */
function makeSource(opts: { unresolvable?: string[] } = {}) {
  const resolveByTelegramId = mock(async (telegramId: number) => {
    return telegramId === 555
      ? new UserCaller(
          userSubject({
            uuid: MENTOR_UUID,
            name: 'Ментор',
            telegramId: 555,
            roles: ['MENTOR'],
          }),
        )
      : new GuestCaller();
  });
  const resolve = mock(async (uuid: string | undefined) => ({
    subject: () =>
      opts.unresolvable?.includes(uuid ?? '')
        ? undefined
        : uuid === BOT_ADMIN_UUID
          ? admin
          : undefined,
  }));
  const source = {
    apiApp: { dispatch: mock(async () => undefined) } as any,
    eventBus: {} as any,
    school: TEST_SCHOOL,
    callers: { resolve, resolveByTelegramId } as any,
  } satisfies UiAppSource;
  return { source, resolve, resolveByTelegramId };
}

describe('createUiApp — контроллер school (мост)', () => {
  test('собирает UiAppBundle с schoolController и school в resolve', async () => {
    const { source } = makeSource();
    const uiBundle = await createUiApp(source, {
      botAdminUuid: BOT_ADMIN_UUID,
      ...bridgeControllers(),
    });

    expect(uiBundle.schoolController).toBeDefined();
    expect(uiBundle.schoolController.name).toBe('school');
    expect(uiBundle.resolve.school).toEqual(TEST_SCHOOL);
    expect(uiBundle.resolve.callers).toBe(source.callers);
  });

  test('resolve: админ бота — botAdminUuid', async () => {
    const { source } = makeSource();
    const { resolve } = await createUiApp(source, {
      botAdminUuid: BOT_ADMIN_UUID,
      ...bridgeControllers(),
    });

    expect(resolve.botAdminUuid).toBe(BOT_ADMIN_UUID);
  });
});

describe('createUiApp — админ бота', () => {
  test('нет субъекта у BOT_ADMIN_UUID → «BOT_ADMIN_UUID не найден»', async () => {
    const { source } = makeSource({ unresolvable: [BOT_ADMIN_UUID] });

    await expect(
      createUiApp(source, {
        botAdminUuid: BOT_ADMIN_UUID,
        ...bridgeControllers(),
      }),
    ).rejects.toThrow(
      `BOT_ADMIN_UUID не найден: пользователь ${BOT_ADMIN_UUID} не существует`,
    );
  });
});

describe('createUiApp — actorResolver', () => {
  test('известный telegramId → UserCaller над UserAr (isMentor) из callers.resolveByTelegramId', async () => {
    const { source, resolveByTelegramId } = makeSource();
    const { resolve: uiResolve } = await createUiApp(source, {
      botAdminUuid: BOT_ADMIN_UUID,
      ...bridgeControllers(),
    });

    const actor = await uiResolve.actorResolver(555);

    expect(actor).toBeInstanceOf(UserCaller);
    expect(actor?.user.isMentor()).toBe(true);
    expect(actor?.user.uuid).toBe(MENTOR_UUID);
    expect(resolveByTelegramId.mock.calls[0]?.[0]).toBe(555);
  });

  test('незнакомый telegramId (гость, нет записи пользователя) → null', async () => {
    const { source } = makeSource();
    const { resolve } = await createUiApp(source, {
      botAdminUuid: BOT_ADMIN_UUID,
      ...bridgeControllers(),
    });

    expect(await resolve.actorResolver(404)).toBeNull();
  });
});

describe('createUiApp — мост-контроллеры', () => {
  /** Контроллер с именем `school` без сторис — подменяет прежний. */
  class StubSchoolSlot extends U7BotController {
    readonly name = 'school';
    protected override readonly stories: U7BotUiStory[] = [];
  }

  test('переданный schoolController стоит в сборке и в uiApp', async () => {
    const { source } = makeSource();
    const stub = new StubSchoolSlot();

    const bundle = await createUiApp(source, {
      botAdminUuid: BOT_ADMIN_UUID,
      ...bridgeControllers(),
      schoolController: stub,
    });

    expect(bundle.schoolController).toBe(stub);
    expect(bundle.uiApp.getController('school')).toBe(stub);
  });

  test('переданный peerReviewController стоит в сборке и в uiApp под именем peer-review', async () => {
    const { source } = makeSource();
    const bridge = new TransitionBridge();

    const bundle = await createUiApp(source, {
      botAdminUuid: BOT_ADMIN_UUID,
      schoolController: bridge.schoolController,
      streamController: bridge.streamController,
      courseController: bridge.courseController,
      peerReviewController: bridge.peerReviewController,
      learningController: bridge.learningController,
      mentorController: bridge.mentorController,
    });

    expect(bundle.peerReviewController).toBe(bridge.peerReviewController);
    expect(bundle.uiApp.getController('peer-review')).toBe(
      bridge.peerReviewController,
    );
  });

  test('переданный streamController стоит в сборке', async () => {
    const { source } = makeSource();
    const bridge = new TransitionBridge();

    const bundle = await createUiApp(source, {
      botAdminUuid: BOT_ADMIN_UUID,
      ...bridgeControllers(),
      streamController: bridge.streamController,
    });

    expect(bundle.streamController).toBe(bridge.streamController);
  });

  test('переданный learningController стоит в сборке и в uiApp под именем learning', async () => {
    const { source } = makeSource();
    const bridge = new TransitionBridge();

    const bundle = await createUiApp(source, {
      botAdminUuid: BOT_ADMIN_UUID,
      ...bridgeControllers(),
      learningController: bridge.learningController,
    });

    expect(bundle.learningController).toBe(bridge.learningController);
    expect(bundle.uiApp.getController('learning')).toBe(
      bridge.learningController,
    );
  });

  test('переданный mentorController стоит в сборке и в uiApp под именем mentor', async () => {
    const { source } = makeSource();
    const bridge = new TransitionBridge();

    const bundle = await createUiApp(source, {
      botAdminUuid: BOT_ADMIN_UUID,
      ...bridgeControllers(),
      mentorController: bridge.mentorController,
    });

    expect(bundle.mentorController).toBe(bridge.mentorController);
    expect(bundle.uiApp.getController('mentor')).toBe(bridge.mentorController);
  });

  test('порядок контроллеров uiApp: app, school, stream, course, learning, mentor, questionnaire, peer-review', async () => {
    const { source } = makeSource();

    const { uiApp } = await createUiApp(source, {
      botAdminUuid: BOT_ADMIN_UUID,
      ...bridgeControllers(),
    });

    // Карта контроллеров защищена: порядок регистрации виден только по ней.
    const registered = (
      uiApp as unknown as { controllers: Map<string, unknown> }
    ).controllers;
    expect([...registered.keys()]).toEqual([
      'app',
      'school',
      'stream',
      'course',
      'learning',
      'mentor',
      'questionnaire',
      'peer-review',
    ]);
  });
});
