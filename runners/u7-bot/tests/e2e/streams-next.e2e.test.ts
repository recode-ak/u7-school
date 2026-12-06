import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import {
  CreateStreamUcDef,
  GetStudentInStreamUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import {
  ListUserWishesUcDef,
  WishModuleDef,
} from '@u7-scl/domain/wish/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import { type BridgePerson, BridgeWorld } from '../helpers/bridge-world';
import { dropStudent } from '../helpers/student-fate';
import { waitUntil } from '../helpers/wait-until';
import { CORE_EDUCATION_WORLD, type WorldDefinition } from '../worlds';

// «Что дальше?» выпускника на беседе: карточка потока → «🤔 Что дальше?»
// → выбор. Выбор пишет запись и событие, реакция пересчитывает основания
// выпускник, чью тему бот не удалял, остаётся в группе студентов при
// уходе по другой записи и при смене выбора. Тем у потоков нет, поэтому основание —
// «выпускник» (`graduate`), а не только выбор; различие «дальше/повторить» и
// «не решил» — в тестах `GroupBasesDqs`. «Никого не исключили» читается по
// тишине `QUIET_MS` и контрольному исключению, которое доходит ровно одним
// баном: так видно, что реакция жива.

const STUDENT_GROUP = TEST_SCHOOL.studentGroup.id;

const MARINA_TG = 1007; // «Марина» — прошла модуль потока 2 (advanced)
const ROOKIE_TG = 1030; // «Новобранец» — только учится, оснований нет
const MENTOR_TG = 1004; // «Алексей», ментор потоков мира — открывает набор
const QUIET_MS = 200;

/** Модуль потока 2 и следующий за ним в курсе «Основы программирования». */
const ACTIVE_MODULE = 'a0a0a0a0-a0a0-a0a0-a0a0-a0a0a0a0a0a0';
const NEXT_MODULE = 'a1a1a1a1-b1b1-4b1b-8b1b-b1b1b1b1b1b1';
const NEXT_MODULE_TITLE = 'Базовые алгоритмы и поиск';
const INVITE_LINK = 'Приглашение на поток';

const ACTIVE_ROW = '🔵 JS Core — Поток 2';
const ACTIVE_TITLE = 'JS Core — Поток 2';
const ACTIVE_STREAM = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
/** Поток 1: набор, в нём у Марины и Новобранца живые записи. */
const ENROLLING_STREAM = 'e0e0e0e0-e0e0-e0e0-e0e0-e0e0e0e0e0e0';
const MARINA_LIVE = 'f5f5f5f5-f5f5-f5f5-f5f5-f5f5f5f5f5f5';
const ROOKIE_LIVE = 'f6f6f6f6-f6f6-f6f6-f6f6-f6f6f6f6f6f6';

const WHAT_NEXT = '🤔 Что дальше?';
const WANTS_REPEAT = '🔁 Хочу повторить';
const UNDECIDED = '🤔 Пока не решил';
const WANTS_NEXT = '🎯 Хочу учиться дальше';
const TO_STREAM = 'К потоку';
const CHOSEN_TO_STREAM = '📋 К потоку';

/** Мир `core-education` плюс живые записи Марины и Новобранца в потоке 1. */
const NEXT_WORLD: WorldDefinition = {
  ...CORE_EDUCATION_WORLD,
  name: 'core-education-choose-next',
  description: 'Мир с выпускницей, у которой есть и другая живая запись',
  persons: [
    ...(CORE_EDUCATION_WORLD.persons ?? []),
    {
      key: 'rookie',
      name: 'Новобранец',
      telegramId: ROOKIE_TG,
      roles: ['GUEST'],
      registeredAt: 'T-5d',
    },
  ],
  students: [
    ...(CORE_EDUCATION_WORLD.students ?? []),
    {
      key: 'student-marina-s0',
      uuid: MARINA_LIVE,
      personKey: 'marina',
      streamKey: 'stream-0-enrollment',
      enrolledAt: 'T-1d',
      status: 'enrolled',
      steps: [],
    },
    {
      key: 'student-rookie-s0',
      uuid: ROOKIE_LIVE,
      personKey: 'rookie',
      streamKey: 'stream-0-enrollment',
      enrolledAt: 'T-1d',
      status: 'enrolled',
      steps: [],
    },
  ],
};

/** Подписи кнопок последнего сообщения человека. */
const labelsOfLast = (person: BridgePerson) =>
  person
    .last()
    .keyboard.flat()
    .map((button) => button.text);

/** `/start` → «🏫 Школа» → «📚 Потоки» → карточка потока 2 → «🤔 Что дальше?». */
async function openNext(person: BridgePerson): Promise<void> {
  await person.say('/start');
  await person.press('🏫 Школа');
  await person.press('📚 Потоки');
  await person.press(ACTIVE_ROW);
  await person.press(WHAT_NEXT);
}

/** Бан и разбан человека `tg` в группе студентов. */
const exclusionsOf = (
  world: BridgeWorld,
  method: 'banChatMember' | 'unbanChatMember',
  tg: number,
) =>
  world.api.journal.filter(
    (call) =>
      call.method === method &&
      String(call.params.chat_id) === String(STUDENT_GROUP) &&
      call.params.user_id === tg,
  );

/** Свой выбор «что дальше» человека `tg` в потоке 2 — глазами домена. */
const nextOf = async (world: BridgeWorld, tg: number) => {
  const actor = await world.app.userByTelegramId(tg);
  return expectOk(
    await world.app.apiApp.dispatch(
      StreamModuleDef,
      GetStudentInStreamUcDef.command({ streamId: ACTIVE_STREAM }),
      actor,
      testTrace(),
    ),
  ).student?.completionDetails?.nextPreference;
};

describe('E2E: «Что дальше?» выпускника (беседа)', () => {
  let world: BridgeWorld;
  let marina: BridgePerson;

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-next-e2e', { world: NEXT_WORLD });
    marina = world.person(MARINA_TG);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Уход по записи в потоке 1: Марина — своей живой, Новобранец — тоже своей. */
  const leave = (tg: number, studentId: string) =>
    dropStudent(world.app, {
      studentTelegramId: tg,
      streamId: ENROLLING_STREAM,
      studentId,
    });

  /** Контроль: Новобранец без оснований уходит — его исключают ровно один раз; реакция жива. */
  const controlExclusion = async () => {
    await leave(ROOKIE_TG, ROOKIE_LIVE);
    await waitUntil(
      () => exclusionsOf(world, 'unbanChatMember', ROOKIE_TG).length > 0,
    );
    await Bun.sleep(QUIET_MS);
    expect(exclusionsOf(world, 'banChatMember', ROOKIE_TG)).toHaveLength(1);
  };

  test('выпускнику с карточки открывается «Что дальше?»: три выбора и «К потоку»; студенту, не завершившему модуль, кнопки на карточке нет', async () => {
    await openNext(marina);

    expect(marina.last().text).toContain('Что дальше?');
    expect(marina.last().text).toContain(ACTIVE_TITLE);
    expect(labelsOfLast(marina)).toEqual(
      expect.arrayContaining([WANTS_NEXT, WANTS_REPEAT, UNDECIDED, TO_STREAM]),
    );

    const rookie = world.person(ROOKIE_TG);
    await rookie.say('/start');
    await rookie.press('🏫 Школа');
    await rookie.press('📚 Потоки');
    await rookie.press(ACTIVE_ROW);

    expect(labelsOfLast(rookie)).not.toContain(WHAT_NEXT);
  });

  test('«🔁 Хочу повторить» записан — экран итога: выбор и что дальше, без «Назад»; «📋 К потоку» возвращает на карточку; при уходе по другой записи Марина остаётся в группе студентов', async () => {
    await openNext(marina);

    await marina.press(WANTS_REPEAT);

    expect(marina.last().text).toContain('✅ Выбор записан');
    expect(marina.last().text).toContain('Твой выбор: «Хочу повторить»');
    expect(marina.last().text).toContain('Что дальше:');
    expect(labelsOfLast(marina)).not.toContain('Назад');
    expect(await nextOf(world, MARINA_TG)).toBe('wants_repeat');

    await marina.press(CHOSEN_TO_STREAM);
    expect(marina.last().text).toContain(ACTIVE_TITLE);

    await leave(MARINA_TG, MARINA_LIVE);
    await controlExclusion();

    expect(exclusionsOf(world, 'banChatMember', MARINA_TG)).toEqual([]);
    expect(exclusionsOf(world, 'unbanChatMember', MARINA_TG)).toEqual([]);
  });

  test('смена на «🤔 Пока не решил» не исключает: тема не удалена, основание — выпускник (graduate); строка выбора обновилась', async () => {
    await leave(MARINA_TG, MARINA_LIVE);
    await openNext(marina);

    await marina.press(WANTS_REPEAT);
    await openNext(marina);
    await marina.press(UNDECIDED);

    expect(marina.last().text).toContain('Твой выбор: «Пока не решил»');
    expect(await nextOf(world, MARINA_TG)).toBe('undecided');

    await controlExclusion();

    expect(exclusionsOf(world, 'banChatMember', MARINA_TG)).toEqual([]);
    expect(exclusionsOf(world, 'unbanChatMember', MARINA_TG)).toEqual([]);
  });

  /** Активные желания человека `tg` — глазами домена: цель-модуль. */
  const activeWishes = async (tg: number) => {
    const actor = await world.app.userByTelegramId(tg);
    const wishes = expectOk(
      await world.app.apiApp.dispatch(
        WishModuleDef,
        ListUserWishesUcDef.command({}),
        actor,
        testTrace(),
      ),
    );
    return wishes
      .filter((wish) => ['expressed', 'confirmed'].includes(wish.status))
      .map((wish) => wish.target);
  };

  /** Ментор открывает набор: новый поток модуля `moduleId`. */
  const openEnrollment = async (moduleId: string) => {
    const mentor = await world.app.userByTelegramId(MENTOR_TG);
    expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        CreateStreamUcDef.command({
          title: 'Новый набор',
          description: 'Набор после выбора выпускника',
          moduleId,
          startDate: Date.UTC(2099, 0, 1, 14),
        }),
        mentor,
        testTrace(),
      ),
    );
  };

  /** Сообщения Марины с кнопкой приглашения на поток. */
  const invitations = () =>
    marina
      .lines()
      .filter((line) =>
        line.keyboard.flat().some((button) => button.text === INVITE_LINK),
      );

  test('экран называет, что ждёт после кнопки: следующий модуль курса и приглашение, «не решил» — без приглашений', async () => {
    await openNext(marina);

    expect(marina.last().text).toContain(
      `когда откроется набор на модуль «${NEXT_MODULE_TITLE}», бот пришлёт приглашение`,
    );
    expect(marina.last().text).toContain('приглашений не будет');
  });

  test('«🎯 Хочу учиться дальше» → желание следующего модуля → открытие набора на него — Марине приглашение', async () => {
    await openNext(marina);

    await marina.press(WANTS_NEXT);
    await waitUntil(async () => (await activeWishes(MARINA_TG)).length > 0);

    expect(await activeWishes(MARINA_TG)).toEqual([
      { kind: 'module', moduleId: NEXT_MODULE },
    ]);

    await openEnrollment(NEXT_MODULE);
    await waitUntil(() => invitations().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(invitations()).toHaveLength(1);
  });

  test('«🔁 Хочу повторить», затем «🤔 Пока не решил» — желание отменено, набор на модуль приглашения не шлёт', async () => {
    await openNext(marina);

    await marina.press(WANTS_REPEAT);
    await waitUntil(async () => (await activeWishes(MARINA_TG)).length > 0);
    expect(await activeWishes(MARINA_TG)).toEqual([
      { kind: 'module', moduleId: ACTIVE_MODULE },
    ]);

    await openNext(marina);
    await marina.press(UNDECIDED);
    await waitUntil(async () => (await activeWishes(MARINA_TG)).length === 0);

    await openEnrollment(ACTIVE_MODULE);
    await Bun.sleep(QUIET_MS);

    expect(invitations()).toEqual([]);
  });
});
