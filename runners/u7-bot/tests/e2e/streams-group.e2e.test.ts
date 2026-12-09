import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import {
  GetStudentInStreamUcDef,
  GetStudentProgressUcDef,
  StreamModuleDef,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import {
  SetDirectChannelUcDef,
  SetTimeZoneUcDef,
  UserModuleDef,
} from '@u7-scl/domain/user/contract';
import { UserCaller } from 'dmg-core';
import { expectOk, testTrace } from 'dmg-core/testing';
import type { BotChatLine } from 'dmg-ui/tg-bot/testing';
import { BotWorld } from '../helpers/bot-world';
import { envelopeOf } from '../helpers/envelope-of';
import { dropStudent, markAbandoned } from '../helpers/student-fate';
import { waitUntil } from '../helpers/wait-until';
import { CORE_EDUCATION_WORLD, type WorldDefinition } from '../worlds';

// Группа студентов школы на `dmg-ui`: вступление постороннего — уведомление только
// организаторам школы (менторы потоков его не получают), посторонний —
// зарегистрированный человек без любого основания остаться в группе (запись
// студента, выбор «дальше», выпускник, роль школы); человек без аккаунта
// группой не регистрируется: вступившего напрямую бот убирает и сообщает
// организатору, заявку отклоняет и просит сначала открыть бота, заблокировавшему
// бота отклоняет молча; заявка зарегистрированного: с основанием бот
// одобряет сам и организаторам тишина, без основания — одно сообщение со ссылкой
// на экран заявки, «Принять» и «Отклонить» (с подтверждением) исполняет Telegram,
// человеку бот не пишет; вошедшего в обход организатор исключает с экрана
// «Участники без основания»; ошибка Telegram не ломает команду домена (UC `ok`,
// состояние решено, в журнале пакета `warn`); уход студента — уведомление
// ментору; уход студента с потока любым путём — исключение из группы, повтор
// апдейта и события — один раз. Ветки экранов и домена здесь не перепроверяются:
// они в их тестах (`group-request.scode.test.ts`, `group-outsiders.scode.test.ts`,
// тесты UC участника).
// Группа студентов — `TEST_SCHOOL.studentGroup.id`, а не группа потока
// (потоки мира группы не заводят). «Ничего не придёт» — по
// тишине `QUIET_MS` и контрольному событию, которое доходит ровно одним
// сообщением: так видно, что приём жив, а предыдущий апдейт ничего не дал.
// Тексты уведомлений закреплены снимками видов; здесь — получатели, число
// сообщений, ссылка и исключение. Срок бана пакета не закрепляется.

const STUDENT_GROUP = TEST_SCHOOL.studentGroup.id;
const COMMUNITY_GROUP = TEST_SCHOOL.communityGroup.id;
/** Группа бывшего потока мира: теперь — одна из чужих групп. */
const OLD_STREAM_GROUP = -1_002_222_222_222;
const FOREIGN_GROUP = -1_007_777_777_777;
/** id бота — тот же, что у `TestUpdates` и стенда. */
const BOT = 7_350_007_777;

const GUEST_TG = 1001; // «Гость»: профиль есть, учёбы нет
const ANDREY_TG = 1003; // «Андрей» — студент потока 2 (active)
const MENTOR_TG = 1004; // «Алексей» — ментор потоков мира (набор и идущий)
const MENTOR2_TG = 1009; // «Виктор» — ментор потока набора, добавленного миром
const ROOKIE_TG = 1020; // «Новобранец» — зачислен (`enrolled`) в поток Виктора
const QUITTER_TG = 1021; // «Бросивший» — запись `abandoned` в потоке 2
const OLD_MENTOR_TG = 1022; // «Старый Ментор» — ведёт только завершённый поток
const ORGANIZER_TG = 1030; // «Организатор» — организатор школы мира, не ментор
const STRANGER_TG = 999_001; // аккаунта нет и не будет: бот его не регистрирует
const NEWCOMER_TG = 424_242; // «Аскар», ник askar_zh: зарегистрирован, оснований в группе нет
const CONTROL_TG = 424_243; // «Контроль», без ника: зарегистрирован, оснований в группе нет

const ANDREY_USER_ID = '33333333-3333-3333-3333-333333333333';
const ANDREY_RECORD = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0';
const STREAM_ID = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
const STREAM_TITLE = 'JS Core — Поток 2';
const MENTOR2_STREAM_TITLE = 'Поток Виктора';
/** Организатор школы без профиля: ключ без записи среди людей мира — у него нет собеседника. */
const GHOST_ORGANIZER = 'ghost-organizer';

const CARD_LINK = 'Карточка потока';
/** Ссылки уведомлений организатору: подписи — `label` экранов. */
const REQUEST_LINK = 'Заявка в группу студентов';
const OUTSIDERS_LINK = 'Участники без основания';
const OUTSIDER = 'вошёл участник без основания';
const NEED_DECISION = 'Основания войти нет — нужно решение.';
const APPROVED_LINE = '✅ Заявка принята: человек в группе студентов.';
const DECLINED_LINE = '❌ Заявка отклонена: в группу человек не войдёт.';
const NO_OUTSIDERS = '✅ Участников без основания нет.';
const APPROVE = '✅ Принять';
const DECLINE = '❌ Отклонить';
const EXCLUDE_ASKAR = '🚪 Исключить: Аскар';
const LEFT_GROUP = 'покинул группу студентов';
/** Ожидание «ничего не придёт» — у подставного Telegram нет события «тишина». */
const QUIET_MS = 200;

/**
 * Мир `core-education` плюс: поток набора Виктора, зачисленный в него
 * Новобранец, Бросивший с записью `abandoned` в потоке 2, Старый Ментор,
 * чей единственный поток завершён, и Организатор — организатор школы мира.
 * Алексей ведёт и набор, и идущий поток.
 */
const GROUP_WORLD: WorldDefinition = {
  ...CORE_EDUCATION_WORLD,
  name: 'core-education-student-group',
  description:
    'Мир с менторами идущих потоков и без них, организатором школы, студентами по статусам',
  organizers: ['organizer'],
  persons: [
    ...(CORE_EDUCATION_WORLD.persons ?? []),
    {
      key: 'rookie',
      name: 'Новобранец',
      telegramId: ROOKIE_TG,
      roles: ['GUEST'],
      registeredAt: 'T-5d',
    },
    {
      key: 'quitter',
      name: 'Бросивший',
      telegramId: QUITTER_TG,
      roles: ['GUEST'],
      registeredAt: 'T-30d',
      nick: 'quit_er',
    },
    {
      key: 'oldMentor',
      name: 'Старый Ментор',
      telegramId: OLD_MENTOR_TG,
      roles: ['MENTOR'],
      registeredAt: 'T-90d',
    },
    {
      key: 'organizer',
      name: 'Организатор',
      telegramId: ORGANIZER_TG,
      roles: ['GUEST'],
      registeredAt: 'T-90d',
    },
    {
      key: 'askar',
      name: 'Аскар',
      telegramId: NEWCOMER_TG,
      roles: ['GUEST'],
      registeredAt: 'T-3d',
      nick: 'askar_zh',
    },
    {
      key: 'control',
      name: 'Контроль',
      telegramId: CONTROL_TG,
      roles: ['GUEST'],
      registeredAt: 'T-3d',
    },
  ],
  streams: [
    ...(CORE_EDUCATION_WORLD.streams ?? []),
    {
      key: 'stream-mentor2-enrollment',
      title: MENTOR2_STREAM_TITLE,
      description: 'Набор у второго ментора.',
      courseKey: 'course-js-basics',
      moduleKey: 'mod-js-syntax',
      mentorKey: 'mentor2',
      status: 'enrollment',
      startedAt: 'T+7d',
    },
    {
      key: 'stream-old-completed',
      title: 'Давний поток',
      description: 'Завершённый поток: ментор не считается ведущим.',
      courseKey: 'course-js-basics',
      moduleKey: 'mod-js-syntax',
      mentorKey: 'oldMentor',
      status: 'completed',
      startedAt: 'T-120d',
    },
  ],
  students: [
    ...(CORE_EDUCATION_WORLD.students ?? []),
    {
      key: 'student-rookie',
      personKey: 'rookie',
      streamKey: 'stream-mentor2-enrollment',
      enrolledAt: 'T-1d',
      status: 'enrolled',
      steps: [],
    },
    {
      key: 'student-quitter',
      personKey: 'quitter',
      streamKey: 'stream-2-active',
      enrolledAt: 'T-15d',
      status: 'abandoned',
      steps: [],
    },
  ],
};

/** Тот же мир, но Алексей — и ментор школы, и её организатор: две роли, одно сообщение. */
const DUAL_WORLD: WorldDefinition = {
  ...GROUP_WORLD,
  name: 'core-education-student-group-dual',
  organizers: ['organizer', 'dev'],
};

/** Тот же мир, но среди организаторов школы есть человек без профиля. */
const GHOST_WORLD: WorldDefinition = {
  ...GROUP_WORLD,
  name: 'core-education-student-group-ghost',
  organizers: ['organizer', GHOST_ORGANIZER],
};

const withText = (lines: readonly BotChatLine[], text: string) =>
  lines.filter((line) => line.text.includes(text));

const labelsOf = (line: BotChatLine): string[] =>
  line.keyboard.flat().map((button) => button.text);

/** Журнал ответов на заявку (`approve`/`decline`) человеку `tg` в группе `chat`. */
const decisionsOf = (
  world: BotWorld,
  method: 'approveChatJoinRequest' | 'declineChatJoinRequest',
  tg: number,
  chat: number | string = STUDENT_GROUP,
) =>
  world.api.journal.filter(
    (call) =>
      call.method === method &&
      String(call.params.chat_id) === String(chat) &&
      call.params.user_id === tg,
  );

/** Отказы Telegram в журнале пакета: `warn` «Bot API отказал». */
const refusalWarns = (world: BotWorld) =>
  world.logger.records.filter(
    (record) =>
      record.level === 'warn' && record.message.includes('Bot API отказал'),
  );

/** Журнал бана и разбана человека `tg` в группе `chat`. */
const exclusionsOf = (
  world: BotWorld,
  method: 'banChatMember' | 'unbanChatMember',
  chat: number | string = STUDENT_GROUP,
  tg: number = ANDREY_TG,
) =>
  world.api.journal.filter(
    (call) =>
      call.method === method &&
      String(call.params.chat_id) === String(chat) &&
      call.params.user_id === tg,
  );

/** Статус записи Андрея глазами ментора. */
const andreyStatus = async (world: BotWorld) => {
  const mentor = await world.app.userByTelegramId(MENTOR_TG);
  return expectOk(
    await world.app.apiApp.dispatch(
      StreamModuleDef,
      GetStudentProgressUcDef.command({ studentId: ANDREY_RECORD }),
      mentor,
      testTrace(),
    ),
  ).student.status;
};

describe('группа студентов: вступление и уход (BotWorld)', () => {
  let world: BotWorld;

  const mentor = () => world.person(MENTOR_TG);
  const mentor2 = () => world.person(MENTOR2_TG);
  const organizer = () => world.person(ORGANIZER_TG);

  /** Контроль: посторонний вступил — Организатору одно сообщение. */
  const controlOutsider = async () => {
    await world.receive(
      world.updates.joined(STUDENT_GROUP, CONTROL_TG, CONTROL_TG),
    );
    await waitUntil(() => organizer().lines().length > 0);
    await Bun.sleep(QUIET_MS);
  };

  /** Контроль: ушёл студент Андрей — Алексею одно сообщение. */
  const controlLeft = async () => {
    await world.receive(
      world.updates.left(STUDENT_GROUP, ANDREY_TG, ANDREY_TG),
    );
    await waitUntil(() => mentor().lines().length > 0);
    await Bun.sleep(QUIET_MS);
  };

  beforeEach(async () => {
    world = await BotWorld.create('streams-group-e2e', {
      world: GROUP_WORLD,
    });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('посторонний вступил: организатору школы — ровно одно сообщение с именем и ником из профиля; менторам и прочим тишина', async () => {
    await world.receive(
      world.updates.joined(STUDENT_GROUP, NEWCOMER_TG, NEWCOMER_TG),
    );
    await waitUntil(() => organizer().lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(organizer().lines()).toHaveLength(1);
    const notice = organizer().last();
    expect(notice.text).toContain(OUTSIDER);
    expect(notice.text).toContain('Аскар');
    expect(notice.text).toContain('@askar_zh');
    expect(notice.text).toContain('Оснований остаться в группе нет.');
    expect(labelsOf(notice)).toEqual([OUTSIDERS_LINK]);
    // Алексей ведёт потоки, Виктор — ментор школы: уведомление им не уходит.
    for (const tg of [
      MENTOR_TG,
      MENTOR2_TG,
      OLD_MENTOR_TG,
      ANDREY_TG,
      GUEST_TG,
      NEWCOMER_TG,
    ]) {
      expect(world.person(tg).lines()).toEqual([]);
    }
  });

  test('запись `abandoned` без других оснований — посторонний: организатор получает сообщение с её именем и ником, ментор — нет', async () => {
    await world.receive(
      world.updates.joined(STUDENT_GROUP, QUITTER_TG, QUITTER_TG),
    );
    await waitUntil(() => organizer().lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(organizer().lines()).toHaveLength(1);
    expect(organizer().last().text).toContain(OUTSIDER);
    expect(organizer().last().text).toContain('Бросивший');
    expect(organizer().last().text).toContain('@quit_er');
    expect(mentor().lines()).toEqual([]);
  });

  test('вступил человек с основанием (живая запись студента): тишина — после неё контрольный посторонний даёт организатору ровно одно сообщение', async () => {
    await world.receive(
      world.updates.joined(STUDENT_GROUP, ANDREY_TG, ANDREY_TG),
    );
    await Bun.sleep(QUIET_MS);
    expect(organizer().lines()).toEqual([]);
    expect(mentor().lines()).toEqual([]);

    await controlOutsider();

    expect(organizer().lines()).toHaveLength(1);
    expect(organizer().last().text).toContain('Контроль');
    expect(mentor().lines()).toEqual([]);
  });

  test('повтор того же апдейта вступления — одно сообщение организатору', async () => {
    const update = world.updates.joined(
      STUDENT_GROUP,
      NEWCOMER_TG,
      NEWCOMER_TG,
    );

    await world.receive(update);
    await world.receive(update);
    await waitUntil(() => organizer().lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(organizer().lines()).toHaveLength(1);
  });

  test('вошёл, вышел и вошёл тем же аккаунтом: повторный вход после выхода — новый факт, два сообщения о постороннем, а в списке одна строка', async () => {
    const join = () =>
      world.receive(
        world.updates.joined(STUDENT_GROUP, NEWCOMER_TG, NEWCOMER_TG),
      );

    await join();
    await waitUntil(() => withText(organizer().lines(), OUTSIDER).length > 0);
    await world.receive(
      world.updates.left(STUDENT_GROUP, NEWCOMER_TG, NEWCOMER_TG),
    );
    await join();
    await waitUntil(() => withText(organizer().lines(), OUTSIDER).length > 1);
    await Bun.sleep(QUIET_MS);

    expect(withText(organizer().lines(), OUTSIDER)).toHaveLength(2);
    await organizer().press(OUTSIDERS_LINK);
    const rows = organizer()
      .last()
      .text.split('\n')
      .filter((line) => line.startsWith('— '));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toContain('Аскар (@askar_zh)');
    expect(
      labelsOf(organizer().last()).filter((label) =>
        label.startsWith('🚪 Исключить'),
      ),
    ).toEqual([EXCLUDE_ASKAR]);
  });

  test('вошёл и вышел: вышедшего в списке «Участники без основания» нет', async () => {
    await world.receive(
      world.updates.joined(STUDENT_GROUP, NEWCOMER_TG, NEWCOMER_TG),
    );
    await waitUntil(() => organizer().lines().length > 0);
    await world.receive(
      world.updates.left(STUDENT_GROUP, NEWCOMER_TG, NEWCOMER_TG),
    );

    await organizer().press(OUTSIDERS_LINK);

    expect(organizer().last().text).toContain(NO_OUTSIDERS);
    expect(organizer().last().text).not.toContain('Аскар');
    expect(
      labelsOf(organizer().last()).filter((label) =>
        label.startsWith('🚪 Исключить'),
      ),
    ).toEqual([]);
    expect(withText(organizer().lines(), OUTSIDER)).toHaveLength(1);
  });

  test('ушёл студент: ментору его потока — ссылка на карточку, статус записи не меняется', async () => {
    await world.receive(
      world.updates.left(STUDENT_GROUP, ANDREY_TG, ANDREY_TG),
    );
    await waitUntil(() => mentor().lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(mentor().lines()).toHaveLength(1);
    const notice = mentor().last();
    expect(notice.text).toContain('Андрей');
    expect(notice.text).toContain(STREAM_TITLE);
    expect(notice.text).toContain(LEFT_GROUP);
    expect(labelsOf(notice)).toEqual([CARD_LINK]);
    expect(mentor2().lines()).toEqual([]);
    expect(await andreyStatus(world)).toBe('active');

    await mentor().press(CARD_LINK);

    expect(mentor().last().text).toContain(STREAM_TITLE);
  });

  test.each([
    ['гость без учёбы', GUEST_TG],
    ['выбывший (запись abandoned)', QUITTER_TG],
    ['неизвестный (профиля нет)', STRANGER_TG],
  ])(
    'ушёл %s: тишина — после неё контрольный уход студента даёт ровно одно сообщение',
    async (_, tg) => {
      await world.receive(world.updates.left(STUDENT_GROUP, tg, tg));
      await Bun.sleep(QUIET_MS);
      expect(mentor().lines()).toEqual([]);

      await controlLeft();

      expect(mentor().lines()).toHaveLength(1);
      expect(mentor().last().text).toContain('Андрей');
    },
  );

  test('эхо исключения (участника убрал сам бот) — ментору «покинул группу» не приходит, даже у живой записи', async () => {
    await world.receive(world.updates.left(STUDENT_GROUP, ANDREY_TG, BOT));
    await Bun.sleep(QUIET_MS);
    expect(mentor().lines()).toEqual([]);

    await controlOutsider();

    expect(withText(mentor().lines(), LEFT_GROUP)).toEqual([]);
    expect(mentor().lines()).toEqual([]);
    expect(organizer().lines()).toHaveLength(1);
  });

  test.each([
    ['самовыход', 'drop'],
    ['снятие ментором (by_mentor)', 'by_mentor'],
  ] as const)(
    '%s: из группы студентов исключён ровно один раз — бан и сразу разбан студента; группа потока не затронута',
    async (_, how) => {
      if (how === 'drop') {
        await dropStudent(world.app, {
          studentTelegramId: ANDREY_TG,
          streamId: STREAM_ID,
          studentId: ANDREY_RECORD,
        });
      } else {
        await markAbandoned(world.app, {
          callerTelegramId: MENTOR_TG,
          streamId: STREAM_ID,
          studentId: ANDREY_RECORD,
          cause: how,
        });
      }
      await waitUntil(() => exclusionsOf(world, 'unbanChatMember').length > 0);
      await Bun.sleep(QUIET_MS);

      expect(exclusionsOf(world, 'banChatMember')).toHaveLength(1);
      expect(exclusionsOf(world, 'unbanChatMember')).toHaveLength(1);
      const methods = world.api.journal.map((call) => call.method);
      expect(methods.indexOf('banChatMember')).toBeLessThan(
        methods.indexOf('unbanChatMember'),
      );
      expect(exclusionsOf(world, 'banChatMember', OLD_STREAM_GROUP)).toEqual(
        [],
      );
      expect(exclusionsOf(world, 'unbanChatMember', OLD_STREAM_GROUP)).toEqual(
        [],
      );
    },
  );

  /** Событие `student.abandoned` по записи студента `record` — как публикует агрегат. */
  const abandonedOf = (
    record: { uuid: string; userId: string; streamId: string },
    eventId: string,
  ) =>
    envelopeOf(
      StudentEvents.abandoned,
      {
        studentId: record.uuid,
        userId: record.userId,
        streamId: record.streamId,
        who: 'mentor',
        cause: 'inactivity',
      },
      { eventId, aggregateId: record.uuid },
    );

  /** Запись человека `tg` в потоке `STREAM_ID` (`GetStudentInStream`); записи нет — ошибка теста. */
  const recordOf = async (tg: number) => {
    const actor = await world.app.userByTelegramId(tg);
    const student = expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        GetStudentInStreamUcDef.command({ streamId: STREAM_ID }),
        actor,
        testTrace(),
      ),
    ).student;
    if (student === undefined) {
      throw new Error(`нет записи ${tg} в потоке ${STREAM_ID}`);
    }
    return student;
  };

  test('устаревшее событие `student.abandoned` у студента, который учится, — исключения нет', async () => {
    const andrey = await recordOf(ANDREY_TG);
    expect(andrey.status).toBe('active');

    world.app.eventBus.publish(abandonedOf(andrey, 'abandoned-stale'));
    await Bun.sleep(QUIET_MS);

    expect(exclusionsOf(world, 'banChatMember')).toEqual([]);
    expect(exclusionsOf(world, 'unbanChatMember')).toEqual([]);
  });

  test('после перезапуска процесса реакция одна: исключение не удваивается', async () => {
    world = await world.restart();

    await dropStudent(world.app, {
      studentTelegramId: ANDREY_TG,
      streamId: STREAM_ID,
      studentId: ANDREY_RECORD,
    });
    await waitUntil(() => exclusionsOf(world, 'unbanChatMember').length > 0);
    await Bun.sleep(QUIET_MS);

    expect(exclusionsOf(world, 'banChatMember')).toHaveLength(1);
    expect(exclusionsOf(world, 'unbanChatMember')).toHaveLength(1);
  });

  test.each([
    ['группа сообщества', COMMUNITY_GROUP],
    ['бывшая группа потока', OLD_STREAM_GROUP],
    ['чужая группа', FOREIGN_GROUP],
  ])(
    '%s: вступление постороннего организатору не уходит; уход студента ментору — тоже',
    async (_, group) => {
      await world.receive(
        world.updates.joined(group, NEWCOMER_TG, NEWCOMER_TG),
      );
      await world.receive(world.updates.left(group, ANDREY_TG, ANDREY_TG));
      await Bun.sleep(QUIET_MS);
      expect(organizer().lines()).toEqual([]);
      expect(mentor().lines()).toEqual([]);
      expect(mentor2().lines()).toEqual([]);

      await controlOutsider();

      expect(organizer().lines()).toHaveLength(1);
      expect(mentor().lines()).toEqual([]);
      expect(mentor2().lines()).toEqual([]);
    },
  );
});

describe('группа студентов: получатель без собеседника (BotWorld)', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('streams-group-ghost-e2e', {
      world: GHOST_WORLD,
    });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('организатор школы без Telegram: доставки ему нет, в логе warn; настоящему организатору уведомление доходит', async () => {
    await world.receive(
      world.updates.joined(STUDENT_GROUP, NEWCOMER_TG, NEWCOMER_TG),
    );
    await waitUntil(
      () =>
        world.person(ORGANIZER_TG).lines().length > 0 &&
        world.logger.records.some(
          (record) =>
            record.level === 'warn' &&
            record.message.includes('нет собеседника'),
        ),
    );
    await Bun.sleep(QUIET_MS);

    expect(
      world.logger.records.some(
        (record) =>
          record.level === 'warn' && record.message.includes('нет собеседника'),
      ),
    ).toBe(true);
    expect(world.logger.records.some((r) => r.level === 'error')).toBe(false);
    expect(withText(world.person(ORGANIZER_TG).lines(), OUTSIDER)).toHaveLength(
      1,
    );
    expect(world.person(MENTOR_TG).lines()).toEqual([]);
  });
});

describe('группа студентов: заявки на вход (BotWorld)', () => {
  let world: BotWorld;

  const organizer = () => world.person(ORGANIZER_TG);

  /** Заявка Аскара без основания: профиль заведёт регистрация гостя по заявке. */
  const askarRequests = () =>
    world.receive(world.updates.joinRequest(STUDENT_GROUP, NEWCOMER_TG));

  /** Контроль: заявка постороннего без основания — Организатору одно сообщение. */
  const controlRequest = async () => {
    await world.receive(world.updates.joinRequest(STUDENT_GROUP, CONTROL_TG));
    await waitUntil(() => organizer().lines().length > 0);
    await Bun.sleep(QUIET_MS);
  };

  /** Организатор открыл экран заявки по ссылке уведомления. */
  const openRequest = async () => {
    await askarRequests();
    await waitUntil(() => organizer().lines().length > 0);
    await organizer().press(REQUEST_LINK);
  };

  beforeEach(async () => {
    world = await BotWorld.create('streams-group-requests-e2e', {
      world: GROUP_WORLD,
    });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('заявка человека с основанием (живая запись студента): бот одобряет сам — ровно один approveChatJoinRequest; организаторам, менторам и самому человеку тишина', async () => {
    await world.receive(world.updates.joinRequest(STUDENT_GROUP, ANDREY_TG));
    await waitUntil(
      () => decisionsOf(world, 'approveChatJoinRequest', ANDREY_TG).length > 0,
    );
    await Bun.sleep(QUIET_MS);

    expect(
      decisionsOf(world, 'approveChatJoinRequest', ANDREY_TG),
    ).toHaveLength(1);
    expect(decisionsOf(world, 'declineChatJoinRequest', ANDREY_TG)).toEqual([]);
    expect(organizer().lines()).toEqual([]);
    expect(world.person(MENTOR_TG).lines()).toEqual([]);
    expect(world.person(ANDREY_TG).lines()).toEqual([]);

    await controlRequest();

    expect(organizer().lines()).toHaveLength(1);
    expect(organizer().last().text).toContain('Контроль');
    expect(decisionsOf(world, 'approveChatJoinRequest', CONTROL_TG)).toEqual(
      [],
    );
  });

  test('заявка без основания: организатору — ровно одно сообщение с именем, ником и ссылкой на экран заявки; Telegram не отвечен, прочим тишина', async () => {
    await askarRequests();
    await waitUntil(() => organizer().lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(organizer().lines()).toHaveLength(1);
    const notice = organizer().last();
    expect(notice.text).toContain(
      'Заявка в группу студентов: Аскар (@askar_zh).',
    );
    expect(notice.text).toContain(NEED_DECISION);
    expect(labelsOf(notice)).toEqual([REQUEST_LINK]);
    expect(decisionsOf(world, 'approveChatJoinRequest', NEWCOMER_TG)).toEqual(
      [],
    );
    expect(decisionsOf(world, 'declineChatJoinRequest', NEWCOMER_TG)).toEqual(
      [],
    );
    for (const tg of [
      MENTOR_TG,
      MENTOR2_TG,
      OLD_MENTOR_TG,
      ANDREY_TG,
      GUEST_TG,
      NEWCOMER_TG,
    ]) {
      expect(world.person(tg).lines()).toEqual([]);
    }
  });

  test('повтор того же апдейта заявки — одно сообщение организатору', async () => {
    const update = world.updates.joinRequest(STUDENT_GROUP, NEWCOMER_TG);

    await world.receive(update);
    await world.receive(update);
    await waitUntil(() => organizer().lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(organizer().lines()).toHaveLength(1);
  });

  test('человек подал заявку ещё раз, пока первая ждёт, — второго сообщения нет', async () => {
    await askarRequests();
    await waitUntil(() => organizer().lines().length > 0);
    await askarRequests();
    await Bun.sleep(QUIET_MS);

    expect(organizer().lines()).toHaveLength(1);
  });

  test.each([
    ['группа сообщества', COMMUNITY_GROUP],
    ['бывшая группа потока', OLD_STREAM_GROUP],
    ['чужая группа', FOREIGN_GROUP],
  ])(
    '%s: заявка — бот на неё не отвечает и организатору не пишет; контрольная заявка в группу студентов даёт ровно одно сообщение',
    async (_, group) => {
      await world.receive(world.updates.joinRequest(group, ANDREY_TG));
      await world.receive(world.updates.joinRequest(group, NEWCOMER_TG));
      await Bun.sleep(QUIET_MS);

      expect(
        decisionsOf(world, 'approveChatJoinRequest', ANDREY_TG, group),
      ).toEqual([]);
      expect(organizer().lines()).toEqual([]);

      await controlRequest();

      expect(organizer().lines()).toHaveLength(1);
      expect(organizer().last().text).toContain('Контроль');
    },
  );

  test('«Принять»: экран заявки с именем, моментом и причиной → approveChatJoinRequest ровно один; на экране итог «принята» без действий; человеку бот не пишет', async () => {
    await openRequest();
    const screen = organizer().last();

    expect(screen.text).toContain('Заявка в группу студентов');
    expect(screen.text).toContain('Аскар (@askar_zh)');
    expect(screen.text).toContain('Подана: ');
    expect(screen.text).toContain('Основания войти нет.');
    expect(labelsOf(screen)).toEqual(
      expect.arrayContaining([APPROVE, DECLINE]),
    );

    await organizer().press(APPROVE);
    await waitUntil(
      () =>
        decisionsOf(world, 'approveChatJoinRequest', NEWCOMER_TG).length > 0,
    );
    await Bun.sleep(QUIET_MS);

    expect(
      decisionsOf(world, 'approveChatJoinRequest', NEWCOMER_TG),
    ).toHaveLength(1);
    expect(decisionsOf(world, 'declineChatJoinRequest', NEWCOMER_TG)).toEqual(
      [],
    );
    expect(organizer().last().text).toContain(APPROVED_LINE);
    expect(labelsOf(organizer().last())).not.toContain(APPROVE);
    expect(labelsOf(organizer().last())).not.toContain(DECLINE);
    expect(world.person(NEWCOMER_TG).lines()).toEqual([]);
  });

  test('«Отклонить»: сначала подтверждение, Telegram не тронут; «Нет» — заявка ждёт, «Да» — declineChatJoinRequest ровно один, итог «отклонена», человеку бот не пишет', async () => {
    await openRequest();

    await organizer().press(DECLINE);

    expect(organizer().last().text).toContain('Отклонить заявку?');
    expect(labelsOf(organizer().last())).toEqual(
      expect.arrayContaining(['Да', 'Нет']),
    );
    expect(decisionsOf(world, 'declineChatJoinRequest', NEWCOMER_TG)).toEqual(
      [],
    );

    await organizer().press('Нет');
    await Bun.sleep(QUIET_MS);

    expect(decisionsOf(world, 'declineChatJoinRequest', NEWCOMER_TG)).toEqual(
      [],
    );
    expect(labelsOf(organizer().last())).toEqual(
      expect.arrayContaining([APPROVE, DECLINE]),
    );

    await organizer().press(DECLINE);
    await organizer().press('Да');
    await waitUntil(
      () =>
        decisionsOf(world, 'declineChatJoinRequest', NEWCOMER_TG).length > 0,
    );
    await Bun.sleep(QUIET_MS);

    expect(
      decisionsOf(world, 'declineChatJoinRequest', NEWCOMER_TG),
    ).toHaveLength(1);
    expect(decisionsOf(world, 'approveChatJoinRequest', NEWCOMER_TG)).toEqual(
      [],
    );
    expect(organizer().last().text).toContain(DECLINED_LINE);
    expect(labelsOf(organizer().last())).not.toContain(APPROVE);
    expect(world.person(NEWCOMER_TG).lines()).toEqual([]);
  });

  test('после отказа человек подал новую заявку — организатору второе сообщение: отказ не блокирует новую заявку', async () => {
    await openRequest();
    await organizer().press(DECLINE);
    await organizer().press('Да');
    await waitUntil(
      () =>
        decisionsOf(world, 'declineChatJoinRequest', NEWCOMER_TG).length > 0,
    );

    await askarRequests();
    await waitUntil(
      () => withText(organizer().lines(), NEED_DECISION).length > 1,
    );
    await Bun.sleep(QUIET_MS);

    expect(withText(organizer().lines(), NEED_DECISION)).toHaveLength(2);
  });
});

describe('группа студентов: два организатора и роли (BotWorld)', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('streams-group-dual-e2e', {
      world: DUAL_WORLD,
    });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('заявка без основания: Алексей — и ментор, и организатор — получает ровно одно сообщение, Организатор — одно, второй ментор — ничего', async () => {
    await world.receive(world.updates.joinRequest(STUDENT_GROUP, NEWCOMER_TG));
    await waitUntil(
      () =>
        world.person(MENTOR_TG).lines().length > 0 &&
        world.person(ORGANIZER_TG).lines().length > 0,
    );
    await Bun.sleep(QUIET_MS);

    expect(world.person(MENTOR_TG).lines()).toHaveLength(1);
    expect(world.person(ORGANIZER_TG).lines()).toHaveLength(1);
    expect(world.person(MENTOR2_TG).lines()).toEqual([]);
  });

  test('вошёл в обход: Алексей с двумя ролями — одно сообщение, Организатор — одно', async () => {
    await world.receive(
      world.updates.joined(STUDENT_GROUP, NEWCOMER_TG, NEWCOMER_TG),
    );
    await waitUntil(
      () =>
        world.person(MENTOR_TG).lines().length > 0 &&
        world.person(ORGANIZER_TG).lines().length > 0,
    );
    await Bun.sleep(QUIET_MS);

    expect(withText(world.person(MENTOR_TG).lines(), OUTSIDER)).toHaveLength(1);
    expect(world.person(MENTOR_TG).lines()).toHaveLength(1);
    expect(world.person(ORGANIZER_TG).lines()).toHaveLength(1);
  });
});

describe('группа студентов: исключение постороннего (BotWorld)', () => {
  let world: BotWorld;

  const organizer = () => world.person(ORGANIZER_TG);

  /** Аскар вошёл в обход; организатор открыл «Участники без основания» по ссылке уведомления. */
  const openOutsiders = async () => {
    await world.receive(
      world.updates.joined(STUDENT_GROUP, NEWCOMER_TG, NEWCOMER_TG),
    );
    await waitUntil(() => organizer().lines().length > 0);
    await organizer().press(OUTSIDERS_LINK);
  };

  beforeEach(async () => {
    world = await BotWorld.create('streams-group-exclude-e2e', {
      world: GROUP_WORLD,
    });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('экран со строкой «— Аскар (@askar_zh), вошёл …» и кнопкой «🚪 Исключить: Аскар»; подтверждение «Да» — бан и сразу разбан человека в группе студентов; список пуст; человеку бот не пишет', async () => {
    await openOutsiders();
    const screen = organizer().last();

    expect(screen.text).toContain('Участники без основания');
    expect(screen.text).toMatch(
      /— Аскар \(@askar_zh\), вошёл \d{2}\.\d{2}\.\d{4}, \d{2}:\d{2}/,
    );
    expect(labelsOf(screen)).toContain(EXCLUDE_ASKAR);

    await organizer().press(EXCLUDE_ASKAR);

    expect(organizer().last().text).toContain(
      'Исключить участника из группы студентов?',
    );
    expect(
      exclusionsOf(world, 'banChatMember', STUDENT_GROUP, NEWCOMER_TG),
    ).toEqual([]);

    await organizer().press('Да');
    await waitUntil(
      () =>
        exclusionsOf(world, 'unbanChatMember', STUDENT_GROUP, NEWCOMER_TG)
          .length > 0,
    );
    await Bun.sleep(QUIET_MS);

    expect(
      exclusionsOf(world, 'banChatMember', STUDENT_GROUP, NEWCOMER_TG),
    ).toHaveLength(1);
    expect(
      exclusionsOf(world, 'unbanChatMember', STUDENT_GROUP, NEWCOMER_TG),
    ).toHaveLength(1);
    const methods = world.api.journal.map((call) => call.method);
    expect(methods.indexOf('banChatMember')).toBeLessThan(
      methods.indexOf('unbanChatMember'),
    );
    expect(organizer().last().text).toContain(NO_OUTSIDERS);
    expect(world.person(NEWCOMER_TG).lines()).toEqual([]);
  });

  test('исключённый вошёл снова в окне: эха выхода от бота нет — второе сообщение организатору и строка в «Участниках без основания»', async () => {
    await openOutsiders();
    await organizer().press(EXCLUDE_ASKAR);
    await organizer().press('Да');
    await waitUntil(
      () =>
        exclusionsOf(world, 'unbanChatMember', STUDENT_GROUP, NEWCOMER_TG)
          .length > 0,
    );
    await Bun.sleep(QUIET_MS);
    expect(withText(organizer().lines(), OUTSIDER)).toHaveLength(1);

    await world.receive(
      world.updates.joined(STUDENT_GROUP, NEWCOMER_TG, NEWCOMER_TG),
    );
    await waitUntil(() => withText(organizer().lines(), OUTSIDER).length > 1);
    await Bun.sleep(QUIET_MS);

    expect(withText(organizer().lines(), OUTSIDER)).toHaveLength(2);

    await organizer().press(OUTSIDERS_LINK);
    const screen = organizer().last();
    expect(screen.text).toContain('Аскар (@askar_zh)');
    expect(labelsOf(screen)).toContain(EXCLUDE_ASKAR);
  });

  test('«Нет» в подтверждении — человек остаётся в списке, Telegram не тронут', async () => {
    await openOutsiders();

    await organizer().press(EXCLUDE_ASKAR);
    await organizer().press('Нет');
    await Bun.sleep(QUIET_MS);

    expect(
      exclusionsOf(world, 'banChatMember', STUDENT_GROUP, NEWCOMER_TG),
    ).toEqual([]);
    expect(labelsOf(organizer().last())).toContain(EXCLUDE_ASKAR);
  });
});

describe('группа студентов: ошибка Telegram не ломает команду домена (BotWorld)', () => {
  let world: BotWorld;

  const organizer = () => world.person(ORGANIZER_TG);

  const requestAndOpen = async () => {
    await world.receive(world.updates.joinRequest(STUDENT_GROUP, NEWCOMER_TG));
    await waitUntil(() => organizer().lines().length > 0);
    await organizer().press(REQUEST_LINK);
  };

  const joinAndOpen = async () => {
    await world.receive(
      world.updates.joined(STUDENT_GROUP, NEWCOMER_TG, NEWCOMER_TG),
    );
    await waitUntil(() => organizer().lines().length > 0);
    await organizer().press(OUTSIDERS_LINK);
  };

  /** После сбоя: пакет записал `warn` (без человека и id), ошибок в журнале нет. */
  const expectOnlyWarn = () => {
    expect(refusalWarns(world).length).toBeGreaterThan(0);
    expect(
      world.logger.records.some((record) => record.level === 'error'),
    ).toBe(false);
    expect(JSON.stringify(refusalWarns(world))).not.toContain(
      String(NEWCOMER_TG),
    );
  };

  beforeEach(async () => {
    world = await BotWorld.create('streams-group-telegram-failure-e2e', {
      world: GROUP_WORLD,
    });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test.each([
    [400, 'Bad Request: USER_ALREADY_PARTICIPANT'],
    [403, 'Forbidden: not enough rights to invite users'],
  ])(
    '«Принять», Telegram отвечает %i: команда выполнена — на экране итог «принята», решение записано; пакет пишет warn',
    async (error_code, description) => {
      await requestAndOpen();
      world.api.failOn('approveChatJoinRequest', { error_code, description });

      await organizer().press(APPROVE);
      await waitUntil(
        () =>
          decisionsOf(world, 'approveChatJoinRequest', NEWCOMER_TG).length > 0,
      );
      await Bun.sleep(QUIET_MS);

      expect(
        decisionsOf(world, 'approveChatJoinRequest', NEWCOMER_TG),
      ).toHaveLength(1);
      expect(organizer().last().text).toContain(APPROVED_LINE);
      expectOnlyWarn();
    },
  );

  test('«Отклонить», Telegram отвечает 400: команда выполнена — на экране итог «отклонена»; пакет пишет warn', async () => {
    await requestAndOpen();
    world.api.failOn('declineChatJoinRequest', {
      error_code: 400,
      description: 'Bad Request: HIDE_REQUESTER_MISSING',
    });

    await organizer().press(DECLINE);
    await organizer().press('Да');
    await waitUntil(
      () =>
        decisionsOf(world, 'declineChatJoinRequest', NEWCOMER_TG).length > 0,
    );
    await Bun.sleep(QUIET_MS);

    expect(
      decisionsOf(world, 'declineChatJoinRequest', NEWCOMER_TG),
    ).toHaveLength(1);
    expect(organizer().last().text).toContain(DECLINED_LINE);
    expectOnlyWarn();
  });

  test('«Исключить», Telegram отвечает 400 на бан: команда выполнена — строка исчезла, список пуст; разбан не вызван; пакет пишет warn', async () => {
    await joinAndOpen();
    world.api.failOn('banChatMember', {
      error_code: 400,
      description: 'Bad Request: user is an administrator of the chat',
    });

    await organizer().press(EXCLUDE_ASKAR);
    await organizer().press('Да');
    await waitUntil(
      () =>
        exclusionsOf(world, 'banChatMember', STUDENT_GROUP, NEWCOMER_TG)
          .length > 0,
    );
    await Bun.sleep(QUIET_MS);

    expect(
      exclusionsOf(world, 'banChatMember', STUDENT_GROUP, NEWCOMER_TG),
    ).toHaveLength(1);
    expect(
      exclusionsOf(world, 'unbanChatMember', STUDENT_GROUP, NEWCOMER_TG),
    ).toEqual([]);
    expect(organizer().last().text).toContain(NO_OUTSIDERS);
    expectOnlyWarn();
  });
});

describe('группа студентов: человек без аккаунта (BotWorld)', () => {
  let world: BotWorld;

  const organizer = () => world.person(ORGANIZER_TG);

  /** Человек с аккаунтом: бот его создаёт только по личному обращению. */
  const hasAccount = async (tg: number) =>
    (await world.app.callers.resolveByTelegramId(tg, testTrace())) instanceof
    UserCaller;

  /** Контроль: зарегистрированный посторонний вступил — организатору прежнее «вошёл без основания». */
  const controlOutsider = async () => {
    const before = withText(organizer().lines(), OUTSIDER).length;
    await world.receive(
      world.updates.joined(STUDENT_GROUP, CONTROL_TG, CONTROL_TG),
    );
    await waitUntil(
      () => withText(organizer().lines(), OUTSIDER).length > before,
    );
    await Bun.sleep(QUIET_MS);
  };

  /** Контроль: заявка зарегистрированного постороннего — организатору одно сообщение. */
  const controlRequest = async () => {
    await world.receive(world.updates.joinRequest(STUDENT_GROUP, CONTROL_TG));
    await waitUntil(() => organizer().lines().length > 0);
    await Bun.sleep(QUIET_MS);
  };

  beforeEach(async () => {
    world = await BotWorld.create('streams-group-stranger-e2e', {
      world: GROUP_WORLD,
    });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('вошёл по ссылке без аккаунта: бан и сразу разбан, организатору одно сообщение без «вошёл без основания», записи нет', async () => {
    await world.receive(
      world.updates.joined(STUDENT_GROUP, STRANGER_TG, STRANGER_TG),
    );
    await waitUntil(() => organizer().lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(
      exclusionsOf(world, 'banChatMember', STUDENT_GROUP, STRANGER_TG),
    ).toHaveLength(1);
    expect(
      exclusionsOf(world, 'unbanChatMember', STUDENT_GROUP, STRANGER_TG),
    ).toHaveLength(1);
    const methods = world.api.journal.map((call) => call.method);
    expect(methods.indexOf('banChatMember')).toBeLessThan(
      methods.indexOf('unbanChatMember'),
    );
    expect(organizer().lines()).toHaveLength(1);
    const notice = organizer().last();
    expect(notice.text).toMatch(/аккаунт/);
    expect(notice.text).toContain('/start');
    expect(notice.text).not.toContain(OUTSIDER);
    for (const tg of [
      MENTOR_TG,
      MENTOR2_TG,
      ANDREY_TG,
      GUEST_TG,
      STRANGER_TG,
    ]) {
      expect(world.person(tg).lines()).toEqual([]);
    }
    expect(await hasAccount(STRANGER_TG)).toBe(false);

    await controlOutsider();

    expect(withText(organizer().lines(), OUTSIDER)).toHaveLength(1);
    expect(organizer().last().text).toContain('Контроль');
  });

  test('заявка без аккаунта: отклонена, человеку одно сообщение «сначала открой бота», организатору тишина, записи нет', async () => {
    await world.receive(world.updates.joinRequest(STUDENT_GROUP, STRANGER_TG));
    await waitUntil(() => world.person(STRANGER_TG).lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(
      decisionsOf(world, 'declineChatJoinRequest', STRANGER_TG),
    ).toHaveLength(1);
    expect(decisionsOf(world, 'approveChatJoinRequest', STRANGER_TG)).toEqual(
      [],
    );
    expect(world.person(STRANGER_TG).lines()).toHaveLength(1);
    const notice = world.person(STRANGER_TG).last();
    expect(notice.text).toContain('/start');
    expect(notice.text).toMatch(/заявк/);
    expect(organizer().lines()).toEqual([]);
    expect(await hasAccount(STRANGER_TG)).toBe(false);

    await controlRequest();

    expect(organizer().lines()).toHaveLength(1);
    expect(organizer().last().text).toContain('Контроль');
  });

  test('заявка того, кто заблокировал бота: отклонена, ни одного сообщения, организатору тишина', async () => {
    expectOk(
      await world.app.apiApp.dispatch(
        UserModuleDef,
        SetDirectChannelUcDef.command({ directChannel: 'blocked' }),
        await world.app.userByTelegramId(NEWCOMER_TG),
        testTrace(),
      ),
    );

    await world.receive(world.updates.joinRequest(STUDENT_GROUP, NEWCOMER_TG));
    await Bun.sleep(QUIET_MS);

    expect(
      decisionsOf(world, 'declineChatJoinRequest', NEWCOMER_TG),
    ).toHaveLength(1);
    expect(world.api.journal.filter((c) => c.method === 'sendMessage')).toEqual(
      [],
    );
    expect(organizer().lines()).toEqual([]);

    await controlRequest();

    expect(organizer().lines()).toHaveLength(1);
    expect(organizer().last().text).toContain('Контроль');
  });
});

describe('группа студентов: время на экране в зоне человека (BotWorld)', () => {
  let world: BotWorld;

  const organizer = () => world.person(ORGANIZER_TG);

  beforeEach(async () => {
    // Часы стоят на якоре мира: 2026-09-23 12:00 UTC.
    world = await BotWorld.create('streams-group-zone-e2e', {
      world: GROUP_WORLD,
      clock: {},
    });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('экран заявки: зона не задана — время школы (Уральск), зона задана — время в зоне организатора', async () => {
    await world.receive(world.updates.joinRequest(STUDENT_GROUP, NEWCOMER_TG));
    await waitUntil(() => organizer().lines().length > 0);
    await organizer().press(REQUEST_LINK);

    expect(organizer().last().text).toContain('Подана: 23.09.2026, 17:00');

    expectOk(
      await world.app.apiApp.dispatch(
        UserModuleDef,
        SetTimeZoneUcDef.command({ timeZone: 'Asia/Tokyo' }),
        await world.app.userByTelegramId(ORGANIZER_TG),
        testTrace(),
      ),
    );
    await world.receive(world.updates.joinRequest(STUDENT_GROUP, CONTROL_TG));
    await waitUntil(() => withText(organizer().lines(), 'Контроль').length > 0);
    await organizer().press(REQUEST_LINK);

    expect(organizer().last().text).toContain('Подана: 23.09.2026, 21:00');
  });
});
