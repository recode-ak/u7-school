import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  CreateStreamUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import {
  CreateCourseWishUcDef,
  WishEvents,
  WishModuleDef,
} from '@u7-scl/domain/wish/contract';
import type { AnyEventDef } from 'dmg-core';
import { expectOk, testTrace } from 'dmg-core/testing';
import * as v from 'valibot';
import { BridgeWorld } from '../helpers/bridge-world';
import { envelopeOf } from '../helpers/envelope-of';
import type { TestApp } from '../helpers/test-app';
import { UiChatWorld } from '../helpers/ui-chat-world';
import { waitUntil } from '../helpers/wait-until';
import { CORE_EDUCATION_WORLD, type WorldDefinition } from '../worlds';

// Уведомления о желаниях на `dmg-ui` (Ф5 трека courses-dmg-ui): желающий
// получает приглашение ссылкой на экран, менторы курса — «желание
// подтверждено», автор желания — нет. Доставку проверяем по чату
// `MemoryBotApi`, а не по записи наблюдателя `notified` (вывод спайка Ф1:
// запись есть и при отсеве повтора, и без собеседника).

const COURSE_ID = 'fafafafa-baba-4aba-8aba-babababababa'; // «Основы программирования»
const COURSE_TITLE = 'Основы программирования';
const FIRST_MODULE = 'a0a0a0a0-a0a0-a0a0-a0a0-a0a0a0a0a0a0'; // «JavaScript Основы», модуль курса
const STREAM_TITLE = 'Основы JS — Поток осени';
const INVITE_LINK = 'Приглашение на поток';

const WISHER_TG = 1002; // «Кандидат»
const MENTOR_TG = 1004; // «Алексей», ментор всех потоков мира
const MENTOR2_TG = 1009; // «Виктор»: в `core-education` без потоков
const MARINA_TG = 1007; // «Марина», не ментор

const MENTOR_UUID = '44444444-4444-4444-4444-444444444444';
const MARINA_UUID = '77777777-7777-4777-8777-777777777777';

/** Ожидание «ничего не придёт» — у подставного Telegram нет события «тишина». */
const QUIET_MS = 200;

/** `core-education`, где поток модуля курса ведёт ещё и Виктор: у курса два ментора. */
const TWO_MENTORS_WORLD: WorldDefinition = {
  ...CORE_EDUCATION_WORLD,
  name: 'wish-two-mentors',
  description:
    'core-education, у модуля курса «Основы программирования» два ментора',
  streams: [
    ...(CORE_EDUCATION_WORLD.streams ?? []),
    {
      key: 'stream-mentor2',
      uuid: 'e7e7e7e7-e7e7-4e7e-8e7e-e7e7e7e7e7e7',
      title: 'JS Core — Поток Виктора',
      description: 'Поток второго ментора модуля курса.',
      courseKey: 'course-js-basics',
      moduleKey: 'mod-js-syntax',
      mentorKey: 'mentor2',
      status: 'active',
      startedAt: 'T-5d',
    },
  ],
};

/** Желание «пройти курс» от Кандидата и открытие набора ментором: событие `invited` — от ER. */
async function openEnrollment(app: TestApp): Promise<void> {
  const wisher = await app.userByTelegramId(WISHER_TG);
  const mentor = await app.userByTelegramId(MENTOR_TG);
  expectOk(
    await app.apiApp.dispatch(
      WishModuleDef,
      CreateCourseWishUcDef.command({ courseId: COURSE_ID }),
      wisher,
      testTrace(),
    ),
  );
  expectOk(
    await app.apiApp.dispatch(
      StreamModuleDef,
      CreateStreamUcDef.command({
        title: STREAM_TITLE,
        description: 'Набор на первый модуль',
        moduleId: FIRST_MODULE,
        startDate: Date.UTC(2026, 9, 1),
      }),
      mentor,
      testTrace(),
    ),
  );
}

/** Событие домена в шину приложения конвертом — как его доставила бы шина. */
function publish<E extends AnyEventDef>(
  app: TestApp,
  event: E,
  payload: v.InferInput<E['payload']>,
  eventId: string = crypto.randomUUID(),
): void {
  app.eventBus.publish(
    envelopeOf(event, v.parse(event.payload, payload) as never, {
      eventId,
      occurredAt: Date.now(),
      aggregateId: crypto.randomUUID(),
    }),
  );
}

describe('приглашение на поток (UiChatWorld)', () => {
  let world: UiChatWorld;

  beforeEach(async () => {
    world = await UiChatWorld.create('wish-invite-chat', TWO_MENTORS_WORLD);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('желание → открытие набора: желающему одно сообщение с курсом, потоком и ссылкой на приглашение', async () => {
    const wisher = world.person(WISHER_TG);

    await openEnrollment(world.app);
    await waitUntil(() => wisher.lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(wisher.lines()).toHaveLength(1);
    expect(wisher.place().text).toContain(COURSE_TITLE);
    expect(wisher.place().text).toContain(STREAM_TITLE);
    expect(wisher.labels()).toEqual([INVITE_LINK]);
  });

  test('нажатие ссылки открывает экран приглашения: поток, «Записаться» и «Отменить желание»', async () => {
    const wisher = world.person(WISHER_TG);
    await openEnrollment(world.app);
    await waitUntil(() => wisher.lines().length > 0);

    await wisher.press(INVITE_LINK);

    expect(wisher.place().text).toContain(STREAM_TITLE);
    expect(wisher.labels()).toEqual(
      expect.arrayContaining(['📝 Записаться', '🗑️ Отменить желание']),
    );
  });
});

describe('желание подтверждено (UiChatWorld)', () => {
  let world: UiChatWorld;

  beforeEach(async () => {
    world = await UiChatWorld.create('wish-confirmed-chat', TWO_MENTORS_WORLD);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('автор — не ментор: каждому ментору курса по одному сообщению с именем автора и курсом, автору — ничего', async () => {
    publish(world.app, WishEvents.confirmed, {
      userId: MARINA_UUID,
      courseId: COURSE_ID,
    });

    await waitUntil(
      () =>
        world.person(MENTOR_TG).lines().length > 0 &&
        world.person(MENTOR2_TG).lines().length > 0,
    );
    await Bun.sleep(QUIET_MS);

    for (const tg of [MENTOR_TG, MENTOR2_TG]) {
      const lines = world.person(tg).lines();
      expect(lines).toHaveLength(1);
      expect(lines[0]?.text).toContain('Марина');
      expect(lines[0]?.text).toContain(COURSE_TITLE);
    }
    expect(world.person(MARINA_TG).lines()).toEqual([]);
  });

  test('автор — сам ментор курса: ему не шлют, второй ментор получает', async () => {
    publish(world.app, WishEvents.confirmed, {
      userId: MENTOR_UUID,
      courseId: COURSE_ID,
    });

    await waitUntil(() => world.person(MENTOR2_TG).lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(world.person(MENTOR2_TG).lines()).toHaveLength(1);
    expect(world.person(MENTOR_TG).lines()).toEqual([]);
  });

  test('тот же конверт дважды — менторам по одному сообщению', async () => {
    const send = () =>
      publish(
        world.app,
        WishEvents.confirmed,
        { userId: MARINA_UUID, courseId: COURSE_ID },
        'event-same',
      );

    send();
    await waitUntil(() => world.person(MENTOR_TG).lines().length > 0);
    send();
    await Bun.sleep(QUIET_MS);

    expect(world.person(MENTOR_TG).lines()).toHaveLength(1);
    expect(world.person(MENTOR2_TG).lines()).toHaveLength(1);
  });
});

describe('приглашение при двух механизмах (BridgeWorld)', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('wish-invite-bridge');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('открытие набора — в чат желающего ровно одно приглашение: беседа `dmg-ui`, не карточка старого механизма', async () => {
    const wisher = world.person(WISHER_TG);

    await openEnrollment(world.app);
    await waitUntil(() => wisher.lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(wisher.lines()).toHaveLength(1);
    expect(
      wisher
        .last()
        .keyboard.flat()
        .map((b) => b.text),
    ).toEqual([INVITE_LINK]);
  });
});
