import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import {
  ListAlumniReviewUcDef,
  RequestGroupReviewJobDef,
  SetNextPreferenceUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import type { BotChatLine } from 'dmg-ui/tg-bot/testing';
import { BridgeWorld } from '../helpers/bridge-world';
import { waitUntil } from '../helpers/wait-until';
import {
  CORE_EDUCATION_WORLD,
  type PersonDef,
  type StreamDef,
  type StudentDef,
  type WorldDefinition,
} from '../worlds';
import { deterministicUuid } from '../worlds/uuid';

// Пересмотр выпускников (Ф7.3, В14, П-2…П-6): Job `requestGroupReview` раз в
// срок спрашивает организаторов одним сообщением со ссылкой на экран «Пересмотр
// выпускников»; на экране организатор отмечает людей и жмёт «Убрать выбранных»
// (с подтверждением; бот исключает из группы студентов тех, у кого не осталось
// оснований) или «Оставить выбранных» (исключения нет, срок считается заново).
// Ветки оснований, срока и текстов — тесты домена, DQS, видов и кода экрана;
// здесь — цепочка Job → уведомление → экран → UC → событие → Telegram.
//
// Мир: срок школы — 6 месяцев, «сегодня» — якорь мира (23.09.2026). Три
// выпускника старше срока: Айгуль (выбора нет), Бауржан («дальше»), Диана
// («повторить»); Ерлан — моложе срока; Андрей — студент идущего потока; Виктор —
// ментор школы с записью выпускника (основание — роль, пересмотру не подлежит).
// Мир не хранит `completedAt` — срок идёт от `updatedAt` записи (В2), поэтому
// выбор «дальше» и «повторить» делается на часах в прошлом: так запись выпускника
// становится «старой». «Организатор» — только организатор школы; Алексей (`dev`) —
// и организатор, и ментор потоков: его сообщение одно (критерий 9).
// Группа студентов — `TEST_SCHOOL.studentGroup.id`. «Ничего не придёт» — по
// тишине `QUIET_MS`. Подпись переключателя выбора («☑️ Отметить выпускника»)
// бриф не называет — выбрана здесь, экран обязан ей следовать.

const STUDENT_GROUP = TEST_SCHOOL.studentGroup.id;
const QUIET_MS = 200;

const ANCHOR = Date.UTC(2026, 8, 23, 12);
const DAY = 24 * 60 * 60 * 1000;

const ANDREY_TG = 1003; // «Андрей» — студент идущего потока 2
const MENTOR_TG = 1004; // «Алексей» — ментор потоков мира и организатор школы
const MENTOR2_TG = 1009; // «Виктор» — ментор школы, у него запись выпускника
const ORGANIZER_TG = 1030; // «Организатор» — только организатор школы
const AIGUL_TG = 1051; // выпускница, выбора нет
const BAURZHAN_TG = 1052; // выпускник, выбрал «дальше»
const DIANA_TG = 1053; // выпускница, выбрала «повторить»
const ERLAN_TG = 1054; // выпускник моложе срока

const id = (prefix: string, key: string) =>
  deterministicUuid(`${prefix}:${key}`);
const STREAM_OLD = id('stream', 'stream-old');
const AIGUL = id('person', 'aigul');
const BAURZHAN = id('person', 'baurzhan');
const DIANA = id('person', 'diana');
const ERLAN = id('person', 'erlan');

const OLD_TITLE = 'JS Core — Давний поток';

/** Дни выпуска по школе (Asia/Oral): якорь −300 / −280 / −260 суток. */
const AIGUL_DAY = '27.11.2025';
const BAURZHAN_DAY = '17.12.2025';
const DIANA_DAY = '06.01.2026';

const HEAD = '🎓 Пересмотр выпускников';
const DUE_HEAD = '🎓 Пора пересмотреть выпускников';
const DUE_ASK = 'Реши, кто остаётся в группе студентов.';
const LINK = 'Пересмотр выпускников';
const TOGGLE = '☑️ Отметить выпускника';
const SELECT_ALL = '☑️ Отметить всех';
const DISMISS = '🚪 Убрать выбранных';
const KEEP = '✅ Оставить выбранных';
const YES = 'Да';
const REQUEST_LINK = 'Заявка в группу студентов';
const APPROVE = '✅ Принять';

const learner = (key: string, name: string, telegramId: number): PersonDef => ({
  key,
  uuid: id('person', key),
  name,
  telegramId,
  roles: ['GUEST'],
  registeredAt: 'T-400d',
});

const stream = (extra: Pick<StreamDef, 'key' | 'uuid' | 'startedAt'>) =>
  ({
    title: OLD_TITLE,
    description: 'Завершённый поток для e2e пересмотра выпускников.',
    courseKey: 'course-js-basics',
    moduleKey: 'mod-js-syntax',
    mentorKey: 'dev',
    status: 'completed',
    ...extra,
  }) satisfies StreamDef;

const graduate = (
  key: string,
  personKey: string,
  streamKey: string,
  enrolledAt: string,
): StudentDef => ({
  key,
  uuid: id('student', key),
  personKey,
  streamKey,
  enrolledAt,
  status: 'advanced',
  steps: [],
});

/**
 * Мир `core-education` без чужих выпускников и кампаний: остаётся студент
 * идущего потока Андрей. Добавлены завершённые потоки (давний и недавний) и
 * выпускники. Организаторы школы — Организатор и Алексей (ментор потоков).
 */
const ALUMNI_WORLD: WorldDefinition = {
  ...CORE_EDUCATION_WORLD,
  name: 'core-education-alumni-review',
  description: 'Мир с выпускниками старше и моложе срока пересмотра',
  organizers: ['organizer', 'dev'],
  campaigns: [],
  reviews: [],
  persons: [
    // Виктор зарегистрирован раньше, чем зачислен: запись выпускника старше срока
    ...(CORE_EDUCATION_WORLD.persons ?? []).map((person) =>
      person.key === 'mentor2' ? { ...person, registeredAt: 'T-400d' } : person,
    ),
    {
      key: 'organizer',
      name: 'Организатор',
      telegramId: ORGANIZER_TG,
      roles: ['GUEST'],
      registeredAt: 'T-400d',
    },
    learner('aigul', 'Айгуль', AIGUL_TG),
    learner('baurzhan', 'Бауржан', BAURZHAN_TG),
    learner('diana', 'Диана', DIANA_TG),
    learner('erlan', 'Ерлан', ERLAN_TG),
  ],
  streams: [
    ...(CORE_EDUCATION_WORLD.streams ?? []),
    stream({ key: 'stream-old', uuid: STREAM_OLD, startedAt: 'T-330d' }),
    stream({
      key: 'stream-young',
      uuid: id('stream', 'stream-young'),
      startedAt: 'T-40d',
    }),
  ],
  students: [
    ...(CORE_EDUCATION_WORLD.students ?? []).filter(
      (student) => student.key === 'student-andrey-s2',
    ),
    graduate('aigul-old', 'aigul', 'stream-old', 'T-300d'),
    graduate('baurzhan-old', 'baurzhan', 'stream-old', 'T-300d'),
    graduate('diana-old', 'diana', 'stream-old', 'T-300d'),
    graduate('mentor2-old', 'mentor2', 'stream-old', 'T-300d'),
    graduate('erlan-young', 'erlan', 'stream-young', 'T-20d'),
  ],
};

const labelsOf = (line: BotChatLine) =>
  line.keyboard.flat().map((button) => button.text);

describe('E2E: пересмотр выпускников (Ф7.3)', () => {
  let world: BridgeWorld;

  const organizer = () => world.person(ORGANIZER_TG);
  const alexey = () => world.person(MENTOR_TG);

  const clock = () => {
    const { clock: current } = world.app;
    if (current === undefined) throw new Error('у мира нет часов');
    return current;
  };

  const caller = (tg: number) => world.app.userByTelegramId(tg);

  /** «Дальше»/«повторить» выбирает сам выпускник на часах в прошлом: запись «стареет». */
  const chooseAt = async (
    daysAgo: number,
    tg: number,
    preference: 'wants_next' | 'wants_repeat',
  ) => {
    clock().set(ANCHOR - daysAgo * DAY);
    expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        SetNextPreferenceUcDef.command({ streamId: STREAM_OLD, preference }),
        await caller(tg),
        testTrace(),
      ),
    );
    clock().set(ANCHOR);
  };

  /** Кому пора по домену, глазами организатора: людей в порядке «давние первыми». */
  const listed = async () =>
    expectOk(
      await world.app.apiApp.dispatch(
        StreamModuleDef,
        ListAlumniReviewUcDef.command({}),
        await caller(ORGANIZER_TG),
        testTrace(),
      ),
    ).alumni.map((row) => row.userId);

  const runReview = async () =>
    expectOk(await world.app.runJob(StreamModuleDef, RequestGroupReviewJobDef));

  /** Уведомления «Пора пересмотреть выпускников» в чате человека. */
  const noticesOf = (tg: number) =>
    world
      .person(tg)
      .lines()
      .filter((line) => line.text.includes(DUE_HEAD));

  /** Прогон Job и ожидание `count` уведомлений организатору. */
  const askOrganizers = async (count: number) => {
    await runReview();
    await waitUntil(() => noticesOf(ORGANIZER_TG).length >= count);
    await Bun.sleep(QUIET_MS);
  };

  /** Бан и разбан человека `tg` в группе студентов. */
  const exclusionsOf = (
    method: 'banChatMember' | 'unbanChatMember',
    tg: number,
  ) =>
    world.api.journal.filter(
      (call) =>
        call.method === method &&
        String(call.params.chat_id) === String(STUDENT_GROUP) &&
        call.params.user_id === tg,
    );

  const bans = () =>
    world.api.journal.filter((call) => call.method === 'banChatMember');

  /** Организатор открыл экран по ссылке последнего уведомления. */
  const openScreen = async () => {
    await organizer().press(LINK);
  };

  /** Последний показ экрана в чате организатора: сообщение, обновляется на месте. */
  const screenText = () =>
    organizer()
      .lines()
      .findLast((line) => line.text.includes(HEAD))?.text ?? '';

  /** Отметить людей переключателем: «Отметить выпускника» и имя в вариантах. */
  const mark = async (...names: readonly string[]) => {
    for (const name of names) {
      await organizer().press(TOGGLE);
      await organizer().press(name);
    }
  };

  beforeEach(async () => {
    world = await BridgeWorld.create('streams-alumni-review-e2e', {
      world: ALUMNI_WORLD,
      clock: {},
    });
    await chooseAt(280, BAURZHAN_TG, 'wants_next');
    await chooseAt(260, DIANA_TG, 'wants_repeat');
    await Bun.sleep(QUIET_MS);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('мир: на пересмотре трое старше срока — давние первыми; молодой, студент идущего потока и ментор школы не в списке', async () => {
    expect(await listed()).toEqual([AIGUL, BAURZHAN, DIANA]);
  });

  test('Job: организатору одно сообщение «Пора пересмотреть выпускников» с числом и ссылкой на экран; Алексей — организатор и ментор — получает одно; прочим тишина; повтор Job в тот же день пуст', async () => {
    await askOrganizers(1);
    await waitUntil(() => noticesOf(MENTOR_TG).length > 0);
    await Bun.sleep(QUIET_MS);

    expect(noticesOf(ORGANIZER_TG)).toHaveLength(1);
    const notice = noticesOf(ORGANIZER_TG)[0] as BotChatLine;
    expect(notice.text).toContain(DUE_HEAD);
    expect(notice.text).toContain('Выпускников на пересмотр: 3.');
    expect(notice.text).toContain(DUE_ASK);
    expect(labelsOf(notice)).toEqual([LINK]);
    expect(organizer().lines()).toHaveLength(1);
    expect(noticesOf(MENTOR_TG)).toHaveLength(1);
    expect(alexey().lines()).toHaveLength(1);
    for (const tg of [
      MENTOR2_TG,
      ANDREY_TG,
      ERLAN_TG,
      AIGUL_TG,
      BAURZHAN_TG,
      DIANA_TG,
    ]) {
      expect(world.person(tg).lines()).toEqual([]);
    }

    const journal = world.api.journal.length;
    await runReview();
    await Bun.sleep(QUIET_MS);

    expect(organizer().lines()).toHaveLength(1);
    expect(alexey().lines()).toHaveLength(1);
    expect(world.api.journal).toHaveLength(journal);
  }, 15_000);

  test('экран по ссылке: строки с выпуском и выбором по порядку, пояснение внизу; отметить двоих → «Убрать выбранных» → подтверждение → оба исключены (бан и разбан), третий, молодой, студент и ментор не тронуты', async () => {
    await askOrganizers(1);

    await openScreen();

    const opened = organizer().last();
    expect(opened.text).toContain(HEAD);
    expect(opened.text).toContain(
      `— Айгуль, «${OLD_TITLE}», выпуск ${AIGUL_DAY}, выбор: «Пока не решил»`,
    );
    expect(opened.text).toContain(
      `— Бауржан, «${OLD_TITLE}», выпуск ${BAURZHAN_DAY}, выбор: «Хочу учиться дальше»`,
    );
    expect(opened.text).toContain(
      `— Диана, «${OLD_TITLE}», выпуск ${DIANA_DAY}, выбор: «Хочу повторить»`,
    );
    expect(opened.text).toContain(
      '«Оставить» — бот спросит снова через 6 мес.',
    );
    expect(labelsOf(opened)).toEqual(
      expect.arrayContaining([SELECT_ALL, TOGGLE]),
    );

    await mark('Айгуль', 'Бауржан');
    await organizer().press(DISMISS);

    expect(bans()).toEqual([]);
    expect(organizer().last().text).toContain(
      'Убрать выбранных из группы студентов?',
    );

    await organizer().press(YES);
    await waitUntil(
      () =>
        exclusionsOf('unbanChatMember', AIGUL_TG).length > 0 &&
        exclusionsOf('unbanChatMember', BAURZHAN_TG).length > 0,
    );
    await Bun.sleep(QUIET_MS);

    for (const tg of [AIGUL_TG, BAURZHAN_TG]) {
      expect(exclusionsOf('banChatMember', tg)).toHaveLength(1);
      expect(exclusionsOf('unbanChatMember', tg)).toHaveLength(1);
    }
    expect(bans()).toHaveLength(2);
    for (const tg of [DIANA_TG, ERLAN_TG, ANDREY_TG, MENTOR2_TG, MENTOR_TG]) {
      expect(exclusionsOf('banChatMember', tg)).toEqual([]);
    }
    expect(await listed()).toEqual([DIANA]);
    expect(screenText()).toContain('— Диана,');
    expect(screenText()).not.toContain('Айгуль');
    expect(screenText()).not.toContain('Бауржан');
  }, 15_000);

  test('«Оставить выбранных»: исключений нет, из списка ушли; через срок снова в списке и в новом уведомлении', async () => {
    await askOrganizers(1);
    await openScreen();

    await mark('Айгуль', 'Бауржан');
    await organizer().press(KEEP);
    await Bun.sleep(QUIET_MS);

    expect(bans()).toEqual([]);
    expect(await listed()).toEqual([DIANA]);
    expect(screenText()).toContain('— Диана,');
    expect(screenText()).not.toContain('Айгуль');

    // 190 суток от якоря: срок (6 месяцев) вышел у оставленных, у Дианы, кого не
    // спросили, и у Ерлана — он стал старше срока позже вопроса
    clock().set(ANCHOR + 190 * DAY);
    await askOrganizers(2);

    expect(noticesOf(ORGANIZER_TG)).toHaveLength(2);
    expect(noticesOf(ORGANIZER_TG)[1]?.text).toContain(
      'Выпускников на пересмотр: 4.',
    );
    expect((await listed()).toSorted()).toEqual(
      [AIGUL, BAURZHAN, DIANA, ERLAN].toSorted(),
    );
    expect(bans()).toEqual([]);

    await openScreen();

    expect(organizer().last().text).toContain('— Айгуль,');
    expect(organizer().last().text).toContain('— Ерлан,');
  }, 15_000);

  test('«Отметить всех» отмечает всю пачку: «Убрать выбранных» исключает всех троих', async () => {
    await askOrganizers(1);
    await openScreen();

    await organizer().press(SELECT_ALL);
    await organizer().press(DISMISS);
    await organizer().press(YES);
    await waitUntil(() =>
      [AIGUL_TG, BAURZHAN_TG, DIANA_TG].every(
        (tg) => exclusionsOf('unbanChatMember', tg).length > 0,
      ),
    );
    await Bun.sleep(QUIET_MS);

    expect(bans()).toHaveLength(3);
    expect(await listed()).toEqual([]);
    expect(screenText()).toContain('✅ Выпускников для пересмотра нет.');
  }, 15_000);

  test('убранный не возвращается в пересмотр и через неделю; вернулся по заявке и принят организатором — остаётся: основание по решению организатора, повторного исключения нет', async () => {
    await askOrganizers(1);
    await openScreen();
    await mark('Айгуль');
    await organizer().press(DISMISS);
    await organizer().press(YES);
    await waitUntil(() => exclusionsOf('unbanChatMember', AIGUL_TG).length > 0);
    await Bun.sleep(QUIET_MS);

    clock().set(ANCHOR + 7 * DAY);
    await runReview();
    await Bun.sleep(QUIET_MS);

    expect(noticesOf(ORGANIZER_TG)).toHaveLength(1);
    expect(await listed()).toEqual([BAURZHAN, DIANA]);

    await world.receive(world.updates.joinRequest(STUDENT_GROUP, AIGUL_TG));
    await waitUntil(() =>
      organizer()
        .lines()
        .some((line) => line.text.includes(REQUEST_LINK)),
    );
    await organizer().press(REQUEST_LINK);
    await organizer().press(APPROVE);
    await waitUntil(() =>
      world.api.journal.some(
        (call) => call.method === 'approveChatJoinRequest',
      ),
    );
    await Bun.sleep(QUIET_MS);

    // 200 суток: срок вышел у Бауржана и Дианы (их спросили в начале) и у Ерлана
    // (стал старше срока позже вопроса); Айгуль — нет: основание теперь по
    // решению организатора, а выпуск убран
    clock().set(ANCHOR + 200 * DAY);
    await askOrganizers(2);

    expect(noticesOf(ORGANIZER_TG)[1]?.text).toContain(
      'Выпускников на пересмотр: 3.',
    );
    expect((await listed()).toSorted()).toEqual(
      [BAURZHAN, DIANA, ERLAN].toSorted(),
    );
    expect(exclusionsOf('banChatMember', AIGUL_TG)).toHaveLength(1);
    expect(exclusionsOf('unbanChatMember', AIGUL_TG)).toHaveLength(1);
  }, 20_000);
});
