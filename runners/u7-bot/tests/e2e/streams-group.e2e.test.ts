import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import {
  GetStudentProgressUcDef,
  StreamModuleDef,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import type { BotChatLine } from 'dmg-ui/tg-bot/testing';
import { BridgeWorld } from '../helpers/bridge-world';
import { envelopeOf } from '../helpers/envelope-of';
import { dropStudent, markAbandoned } from '../helpers/student-fate';
import { waitUntil } from '../helpers/wait-until';
import { CORE_EDUCATION_WORLD, type WorldDefinition } from '../worlds';

// Группа студентов школы на `dmg-ui` (Ф6 трека streams-dmg-ui): вступление
// постороннего и уход студента — уведомления менторам, уход студента с потока
// любым путём — исключение из группы, повтор апдейта и события — один раз.
// Группа студентов — `TEST_SCHOOL.studentGroup.id`, а не `telegramGroupId`
// потоков мира (у них `-1002222222222` и другие). «Ничего не придёт» — по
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
const STRANGER_TG = 999_001; // профиля нет и не будет (не вступал)
const NEWCOMER_TG = 424_242; // посторонний с именем и ником из Telegram

const ANDREY_USER_ID = '33333333-3333-3333-3333-333333333333';
const ANDREY_RECORD = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0';
const STREAM_ID = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
const STREAM_TITLE = 'JS Core — Поток 2';
const MENTOR2_STREAM_TITLE = 'Поток Виктора';
const GHOST_STREAM_TITLE = 'Поток Призрака';
/** Ментор, которого нет среди пользователей: у него нет собеседника. */
const GHOST_MENTOR_ID = 'dead0003-0000-4000-8000-000000000003';

const CARD_LINK = 'Карточка потока';
const OUTSIDER = 'неизвестный участник';
const LEFT_GROUP = 'покинул группу студентов';
/** Ожидание «ничего не придёт» — у подставного Telegram нет события «тишина». */
const QUIET_MS = 200;

/**
 * Мир `core-education` плюс: поток набора Виктора, зачисленный в него
 * Новобранец, Бросивший с записью `abandoned` в потоке 2 и Старый Ментор,
 * чей единственный поток завершён. Алексей ведёт и набор, и идущий поток.
 */
const GROUP_WORLD: WorldDefinition = {
  ...CORE_EDUCATION_WORLD,
  name: 'core-education-student-group',
  description:
    'Мир с менторами идущих потоков и без них, студентами по статусам',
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

/** Тот же мир и идущий поток Призрака; ментора ему подменяет `ghostMentor` — в пользователях его нет. */
const GHOST_WORLD: WorldDefinition = {
  ...GROUP_WORLD,
  name: 'core-education-student-group-ghost',
  streams: [
    ...(GROUP_WORLD.streams ?? []),
    {
      key: 'stream-ghost-active',
      title: GHOST_STREAM_TITLE,
      description: 'Ментор потока — человек без профиля.',
      courseKey: 'course-js-basics',
      moduleKey: 'mod-js-syntax',
      mentorKey: 'oldMentor',
      status: 'active',
      startedAt: 'T-3d',
    },
  ],
};

/**
 * Передаёт поток Призрака ментору без профиля правкой `streams.json` стенда:
 * мир не допускает ментора вне пользователей, а репозиторий читает файл на
 * каждый вызов.
 */
const handToGhost = async (world: BridgeWorld) => {
  const path = `${world.dbDir}/streams/streams.json`;
  const streams = JSON.parse(await Bun.file(path).text()) as Array<
    Record<string, unknown>
  >;
  const ghost = streams.find((stream) => stream.title === GHOST_STREAM_TITLE);
  if (ghost === undefined) throw new Error('в мире нет потока Призрака');
  ghost.mentorId = GHOST_MENTOR_ID;
  await Bun.write(path, JSON.stringify(streams, null, 2));
};

const withText = (lines: readonly BotChatLine[], text: string) =>
  lines.filter((line) => line.text.includes(text));

const labelsOf = (line: BotChatLine): string[] =>
  line.keyboard.flat().map((button) => button.text);

/** Вступление `user` в группу `chat` с именем и ником из Telegram (профиль заведёт регистрация гостя). */
const joinedAs = (
  world: BridgeWorld,
  chat: number,
  user: number,
  profile: { readonly first_name: string; readonly username?: string },
) => {
  const update = world.updates.joined(chat, user, user);
  const member = { ...update.chat_member.new_chat_member.user, ...profile };
  return {
    ...update,
    chat_member: {
      ...update.chat_member,
      from: member,
      old_chat_member: { ...update.chat_member.old_chat_member, user: member },
      new_chat_member: { ...update.chat_member.new_chat_member, user: member },
    },
  };
};

/** Журнал бана и разбана человека `tg` в группе `chat`. */
const exclusionsOf = (
  world: BridgeWorld,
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
const andreyStatus = async (world: BridgeWorld) => {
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

describe('группа студентов: вступление и уход (BridgeWorld)', () => {
  let world: BridgeWorld;

  const mentor = () => world.person(MENTOR_TG);
  const mentor2 = () => world.person(MENTOR2_TG);

  /** Контроль: посторонний вступил — Алексею и Виктору по одному сообщению. */
  const controlOutsider = async () => {
    await world.receive(
      joinedAs(world, STUDENT_GROUP, NEWCOMER_TG, { first_name: 'Контроль' }),
    );
    await waitUntil(
      () => mentor().lines().length > 0 && mentor2().lines().length > 0,
    );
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
    world = await BridgeWorld.create('streams-group-e2e', {
      world: GROUP_WORLD,
    });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('посторонний вступил: каждому ментору идущего потока — ровно одно сообщение с именем и ником из профиля; прочим тишина', async () => {
    await world.receive(
      joinedAs(world, STUDENT_GROUP, NEWCOMER_TG, {
        first_name: 'Аскар',
        username: 'askar_zh',
      }),
    );
    await waitUntil(
      () => mentor().lines().length > 0 && mentor2().lines().length > 0,
    );
    await Bun.sleep(QUIET_MS);

    // Алексей ведёт пять потоков (набор и идущий), но сообщение одно.
    for (const person of [mentor(), mentor2()]) {
      expect(person.lines()).toHaveLength(1);
      const notice = person.last();
      expect(notice.text).toContain(OUTSIDER);
      expect(notice.text).toContain('Аскар');
      expect(notice.text).toContain('@askar_zh');
    }
    for (const tg of [OLD_MENTOR_TG, ANDREY_TG, GUEST_TG, NEWCOMER_TG]) {
      expect(world.person(tg).lines()).toEqual([]);
    }
  });

  test('посторонний без ника: имя из профиля, без «@»', async () => {
    await world.receive(
      joinedAs(world, STUDENT_GROUP, NEWCOMER_TG, { first_name: 'Аскар' }),
    );
    await waitUntil(() => mentor().lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(mentor().lines()).toHaveLength(1);
    expect(mentor().last().text).toContain('Аскар');
    expect(mentor().last().text).not.toContain('@');
  });

  test('вступивший зарегистрирован гостем: профиль с именем и ником', async () => {
    await world.receive(
      joinedAs(world, STUDENT_GROUP, NEWCOMER_TG, {
        first_name: 'Аскар',
        username: 'askar_zh',
      }),
    );

    const newcomer = await world.app.userByTelegramId(NEWCOMER_TG);
    const view = newcomer.user.view();
    expect(view.name).toBe('Аскар');
    expect(view.nick).toBe('askar_zh');
    expect(view.roles).toEqual(['GUEST']);
  });

  test('знакомый без учёбы (профиль есть, записей нет) — посторонний, имя из его профиля', async () => {
    await world.receive(
      world.updates.joined(STUDENT_GROUP, GUEST_TG, GUEST_TG),
    );
    await waitUntil(() => mentor().lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(mentor().lines()).toHaveLength(1);
    expect(mentor().last().text).toContain('Гость');
    expect(mentor2().lines()).toHaveLength(1);
  });

  test('запись `abandoned` — посторонний: ментор получает сообщение с её именем и ником', async () => {
    await world.receive(
      world.updates.joined(STUDENT_GROUP, QUITTER_TG, QUITTER_TG),
    );
    await waitUntil(() => mentor().lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(mentor().lines()).toHaveLength(1);
    expect(mentor().last().text).toContain(OUTSIDER);
    expect(mentor().last().text).toContain('Бросивший');
    expect(mentor().last().text).toContain('@quit_er');
  });

  test.each([
    ['active', ANDREY_TG],
    ['enrolled', ROOKIE_TG],
  ])(
    'вступил студент (%s): тишина — после неё контрольный посторонний даёт ровно по одному сообщению',
    async (_, tg) => {
      await world.receive(world.updates.joined(STUDENT_GROUP, tg, tg));
      await Bun.sleep(QUIET_MS);
      expect(mentor().lines()).toEqual([]);
      expect(mentor2().lines()).toEqual([]);

      await controlOutsider();

      expect(mentor().lines()).toHaveLength(1);
      expect(mentor2().lines()).toHaveLength(1);
      expect(mentor().last().text).toContain('Контроль');
    },
  );

  test('повтор того же апдейта вступления — одно сообщение каждому ментору', async () => {
    const update = joinedAs(world, STUDENT_GROUP, NEWCOMER_TG, {
      first_name: 'Аскар',
    });

    await world.receive(update);
    await world.receive(update);
    await waitUntil(
      () => mentor().lines().length > 0 && mentor2().lines().length > 0,
    );
    await Bun.sleep(QUIET_MS);

    expect(mentor().lines()).toHaveLength(1);
    expect(mentor2().lines()).toHaveLength(1);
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

  test('ушёл зачисленный студент потока Виктора — сообщение Виктору, Алексею тишина', async () => {
    await world.receive(
      world.updates.left(STUDENT_GROUP, ROOKIE_TG, ROOKIE_TG),
    );
    await waitUntil(() => mentor2().lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(mentor2().lines()).toHaveLength(1);
    expect(mentor2().last().text).toContain('Новобранец');
    expect(mentor2().last().text).toContain(MENTOR2_STREAM_TITLE);
    expect(mentor().lines()).toEqual([]);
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

  test('повтор того же апдейта ухода — одно сообщение', async () => {
    const update = world.updates.left(STUDENT_GROUP, ANDREY_TG, ANDREY_TG);

    await world.receive(update);
    await world.receive(update);
    await waitUntil(() => mentor().lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(withText(mentor().lines(), LEFT_GROUP)).toHaveLength(1);
  });

  test('эхо исключения (участника убрал сам бот) — ментору «покинул группу» не приходит, даже у живой записи', async () => {
    await world.receive(world.updates.left(STUDENT_GROUP, ANDREY_TG, BOT));
    await Bun.sleep(QUIET_MS);
    expect(mentor().lines()).toEqual([]);

    await controlOutsider();

    expect(withText(mentor().lines(), LEFT_GROUP)).toEqual([]);
    expect(mentor().lines()).toHaveLength(1);
  });

  test.each([
    ['самовыход', 'drop'],
    ['снятие ментором (by_mentor)', 'by_mentor'],
    ['снятие за бездействие (inactivity)', 'inactivity'],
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

  test('после исключения эхо (убрал бот) ментору «покинул группу» не даёт', async () => {
    await dropStudent(world.app, {
      studentTelegramId: ANDREY_TG,
      streamId: STREAM_ID,
      studentId: ANDREY_RECORD,
    });
    await waitUntil(() => exclusionsOf(world, 'unbanChatMember').length > 0);
    expect(exclusionsOf(world, 'unbanChatMember')).toHaveLength(1);

    await world.receive(world.updates.left(STUDENT_GROUP, ANDREY_TG, BOT));
    await Bun.sleep(QUIET_MS);

    expect(withText(mentor().lines(), LEFT_GROUP)).toEqual([]);
  });

  test('то же событие `student.abandoned` дважды — одно исключение', async () => {
    const abandoned = () =>
      world.app.eventBus.publish(
        envelopeOf(
          StudentEvents.abandoned,
          {
            studentId: ANDREY_RECORD,
            userId: ANDREY_USER_ID,
            streamId: STREAM_ID,
            who: 'mentor',
            cause: 'inactivity',
          },
          { eventId: 'abandoned-twice', aggregateId: ANDREY_RECORD },
        ),
      );

    abandoned();
    abandoned();
    await waitUntil(() => exclusionsOf(world, 'unbanChatMember').length > 0);
    await Bun.sleep(QUIET_MS);

    expect(exclusionsOf(world, 'banChatMember')).toHaveLength(1);
    expect(exclusionsOf(world, 'unbanChatMember')).toHaveLength(1);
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
    '%s: вступление постороннего менторам не уходит; уход студента — тоже',
    async (_, group) => {
      await world.receive(
        world.updates.joined(group, NEWCOMER_TG, NEWCOMER_TG),
      );
      await world.receive(world.updates.left(group, ANDREY_TG, ANDREY_TG));
      await Bun.sleep(QUIET_MS);
      expect(mentor().lines()).toEqual([]);
      expect(mentor2().lines()).toEqual([]);

      await controlOutsider();

      expect(mentor().lines()).toHaveLength(1);
      expect(mentor2().lines()).toHaveLength(1);
    },
  );

  test('группа сообщества как раньше: вступивший зарегистрирован гостем и стал подписчиком', async () => {
    await world.receive(
      world.updates.joined(COMMUNITY_GROUP, NEWCOMER_TG, NEWCOMER_TG),
    );

    const newcomer = await world.app.userByTelegramId(NEWCOMER_TG);
    expect(newcomer.user.view().roles).toEqual(['GUEST', 'SUBSCRIBER']);
  });

  test('текст в группе студентов уведомлений не даёт', async () => {
    await world.receive(
      world.updates.groupText(STUDENT_GROUP, ANDREY_TG, 'всем привет'),
    );
    await Bun.sleep(QUIET_MS);

    expect(mentor().lines()).toEqual([]);
    expect(mentor2().lines()).toEqual([]);
  });
});

describe('группа студентов: получатель без собеседника (BridgeWorld)', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-group-ghost-e2e', {
      world: GHOST_WORLD,
    });
    await handToGhost(world);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('ментор идущего потока без Telegram: доставки ему нет, исключения нет, в логе warn; остальным уведомление доходит', async () => {
    await world.receive(
      joinedAs(world, STUDENT_GROUP, NEWCOMER_TG, { first_name: 'Аскар' }),
    );
    await waitUntil(
      () =>
        world.person(MENTOR_TG).lines().length > 0 &&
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
    expect(withText(world.person(MENTOR_TG).lines(), OUTSIDER)).toHaveLength(1);
    expect(withText(world.person(MENTOR2_TG).lines(), OUTSIDER)).toHaveLength(
      1,
    );
  });
});
