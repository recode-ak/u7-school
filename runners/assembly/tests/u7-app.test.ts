import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  spyOn,
  test,
} from 'bun:test';
import { mkdir, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ContentSnapshot } from '@u7-scl/domain/course/contract';
import {
  CourseModuleDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import {
  GetMyCampaignsUcDef,
  ListScopeFactsUcDef,
  PeerReviewModuleDef,
} from '@u7-scl/domain/peer-review/contract';
import {
  AbandonUcDef,
  GetQuestionnairesByUserUcDef,
  HandleActionUcDef,
  QuestionnaireModuleDef,
  type QuestionnairePool,
  StartQuestionnaireUcDef,
} from '@u7-scl/domain/questionnaire/contract';
import {
  ActivateStreamUcDef,
  CompleteStudentUcDef,
  CreateStreamUcDef,
  EnrollStudentUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import {
  ListUsersUcDef,
  UserModuleDef,
  type UserView,
} from '@u7-scl/domain/user/contract';
import { userSubject } from '@u7-scl/domain/user/testing';
import {
  CancelWishUcDef,
  CreateCourseWishUcDef,
  ListUserWishesUcDef,
  WishEvents,
  WishModuleDef,
} from '@u7-scl/domain/wish/contract';
import {
  type OperationRef,
  ok,
  SystemCaller,
  type Timestamp,
  UserCaller,
} from 'dmg-core';
import {
  type OperationRecord,
  type ReplayClaim,
  type ReplayStore,
  Trace,
} from 'dmg-core/app';
import { TempDir, testTrace } from 'dmg-core/testing';
import * as Shared from '../src';
import { ConsoleLogger } from '../src/console-logger';
import { U7App } from '../src/u7-app';
import type { U7AppEnv } from '../src/u7-app.types';

/** Пользователь-субъект для вызовов UC через `dispatch`. */
const ACTOR: UserView = {
  uuid: '22222222-2222-4222-8222-222222222222',
  name: 'Тестовый актор',
  telegramId: 1,
  roles: ['GUEST'],
  createdAt: Date.UTC(2026, 5, 1),
  updatedAt: Date.UTC(2026, 5, 1),
  version: 0,
};

/** Минимальное окружение для сборки приложения (как прежний тестовый `BotConfig`). */
function makeEnv(dbDir: string): U7AppEnv {
  return {
    mode: 'test',
    dbDir,
    communityGroup: { id: 1, url: 'https://t.me/test-comm' },
    studentGroup: { id: 2, inviteUrl: 'https://t.me/test-stud' },
  };
}

describe('U7App (smoke: сборка с модулем peer-review)', () => {
  let tmp: TempDir;
  let dir: string;

  beforeAll(async () => {
    tmp = TempDir.create('u7-app-');
    dir = tmp.path;
  });

  afterAll(async () => {
    tmp.dispose();
  });

  test('приложение собирается: школа и резолвер из окружения', () => {
    const bundle = new U7App(makeEnv(dir), { logger: new ConsoleLogger() });

    expect(bundle.school.communityGroup.url).toBe('https://t.me/test-comm');
    expect(bundle.appResolver.mode).toBe('test');
    expect(bundle.appResolver.school.studentGroup.inviteUrl).toBe(
      'https://t.me/test-stud',
    );
  });

  test('query-UC модуля (DMG) отвечает через apiApp', async () => {
    const bundle = new U7App(makeEnv(dir), { logger: new ConsoleLogger() });

    // Кампании — модуль DMG: UC доступен через единый вход приложения
    const res = await bundle.apiApp.dispatch(
      PeerReviewModuleDef,
      GetMyCampaignsUcDef.command({}),
      new UserCaller(ACTOR),
      testTrace(),
    );
    expect(res).toEqual({ ok: true, value: [] });
  });

  test('UC рецензий — в модуле DMG', async () => {
    const bundle = new U7App(makeEnv(dir), { logger: new ConsoleLogger() });

    const res = await bundle.apiApp.dispatch(
      PeerReviewModuleDef,
      ListScopeFactsUcDef.command({ scopeId: crypto.randomUUID() }),
      new UserCaller(ACTOR),
      testTrace(),
    );
    expect(res).toEqual({
      ok: true,
      value: { hasReviews: false, reviewsCount: 0 },
    });
  });
});

// ══ Корень сборки (D-50): поля для UI раннера, wish через ApiApp, фасады по dependsOn ══

describe('U7App: сборка', () => {
  let tmp: TempDir;
  let dir: string;
  let app: U7App;

  beforeAll(async () => {
    tmp = TempDir.create('u7-app-assembly-');
    dir = tmp.path;
    app = new U7App(makeEnv(dir), { logger: new ConsoleLogger() });
  });

  afterAll(async () => {
    tmp.dispose();
  });

  test('eventBus — шина DMG: конверт доходит до подписки по Def', async () => {
    const received: string[] = [];
    const unsubscribe = app.eventBus.subscribe(
      WishEvents.confirmed,
      async (envelope) => {
        received.push(envelope.payload.courseId);
      },
    );

    app.eventBus.publish({
      name: WishEvents.confirmed.name,
      payload: { userId: ACTOR.uuid, courseId: COURSE },
      eventId: crypto.randomUUID(),
      occurredAt: Date.now(),
      aggregateId: crypto.randomUUID(),
      cause: { kind: 'request', requestId: crypto.randomUUID() },
      correlationId: crypto.randomUUID(),
    });
    unsubscribe();

    expect(received).toEqual([COURSE]);
  });

  test('UC пользователей — в модуле DMG', async () => {
    const res = await app.apiApp.dispatch(
      UserModuleDef,
      ListUsersUcDef.command({}),
      new UserCaller(ACTOR),
      testTrace(),
    );

    expect(res).toEqual({ ok: true, value: [] });
  });

  test('UC курса — в модуле DMG', async () => {
    const res = await app.apiApp.dispatch(
      CourseModuleDef,
      ListModulesUcDef.command({}),
      new UserCaller(ACTOR),
      testTrace(),
    );

    expect(res).toEqual({ ok: true, value: [] });
  });

  test('UC wish исполняется через apiApp.dispatch', async () => {
    const res = await app.apiApp.dispatch(
      WishModuleDef,
      ListUserWishesUcDef.command({}),
      new UserCaller(ACTOR),
      testTrace(),
    );

    expect(res).toEqual({ ok: true, value: [] });
  });

  test('wish вызывает course через фасад по dependsOn: неизвестный курс — отказ', async () => {
    const res = await app.apiApp.dispatch(
      WishModuleDef,
      CreateCourseWishUcDef.command({ courseId: COURSE }),
      new UserCaller(ACTOR),
      testTrace(),
    );

    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.error.code).toBe('WISH_COURSE_NOT_FOUND');
  });
});

// ══ Отсев повторов команд DMG: хранилище даёт раннер (D-56, Ф4 трека dmg-cleanup) ══

describe('U7App: хранилище отсева повторов команд', () => {
  let tmp: TempDir;
  let dir: string;

  beforeAll(async () => {
    tmp = TempDir.create('u7-app-replay-');
    dir = tmp.path;
  });

  afterAll(async () => {
    tmp.dispose();
  });

  test('команда с requestId клиента идёт через переданное хранилище', async () => {
    const claimed: string[] = [];
    const replay: ReplayStore = {
      claim: async (key): Promise<ReplayClaim> => {
        claimed.push(key);
        return { kind: 'claimed', token: 't' };
      },
      complete: async () => {},
      release: async () => {},
    };
    const bundle = new U7App(
      { ...makeEnv(dir), replay },
      { logger: new ConsoleLogger() },
    );

    await bundle.apiApp.dispatch(
      WishModuleDef,
      CancelWishUcDef.command({ kind: 'course', courseId: COURSE }),
      new UserCaller(ACTOR),
      Trace.fromRequest({
        requestId: 'tg:1#1',
        channel: { name: 'telegram', visitorId: '1' },
      }),
    );

    expect(claimed).toHaveLength(1);
    expect(claimed[0]).toContain('tg:1#1');
  });
});

// ══ Сосуществование (Ф12): legacy-события → ER DMG-модуля wish ══

const RESPONDENT = '5e3d1c2b-7a6f-4e8d-b9c0-a1f2e3d4c5b6';
const QUITTER = '6f4e2d3c-8b7a-4f9e-8a1b-b2c3d4e5f6a7';
const COURSE = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const STREAM = '7a5f3e4d-9c8b-4a0f-9b2c-c3d4e5f6a7b8';
const MODULE = '770e8400-e29b-41d4-a716-446655440003';
const STEP = '33333333-3333-4333-8333-333333333333';

const pool: QuestionnairePool = {
  inviteText: 'Приглашаем пройти опрос',
  whyText: 'Это улучшит твои метрики',
  questions: [
    {
      question: 'Единственный вопрос',
      questionCode: 'q1',
      type: 'choice',
      multiple: false,
      answers: [{ answer: 'Да', answerCode: 'yes' }],
    },
  ],
};

const snapshot: ContentSnapshot = [
  {
    projectId: '11111111-1111-4111-8111-111111111111',
    projectTitle: 'Введение',
    lessons: [
      {
        lessonId: '22222222-2222-4222-8222-222222222222',
        lessonTitle: 'Урок 1',
        stepIds: [STEP],
      },
    ],
  },
];

/** Опубликованный модуль и урок — снимок для `createStream`. */
const legacyModule = {
  uuid: MODULE,
  title: 'Основы JS',
  description: 'Синтаксис языка',
  authorId: RESPONDENT,
  status: 'published',
  projects: [
    {
      uuid: snapshot[0]?.projectId,
      title: 'Введение',
      status: 'published',
      lessonIds: [snapshot[0]?.lessons[0]?.lessonId],
    },
  ],
  createdAt: Date.UTC(2026, 5, 1, 10),
};
const legacyLesson = {
  uuid: snapshot[0]?.lessons[0]?.lessonId,
  moduleId: MODULE,
  title: 'Урок 1',
  status: 'published',
  createdAt: Date.UTC(2026, 5, 1, 10),
  stepIds: [STEP],
  mentorStepIds: [],
};

/** Желание в анкетной ветке (pending) — запись wishes.json. */
const pendingWish = (uuid: string, userId: string) => ({
  uuid,
  userId,
  target: { kind: 'course', courseId: COURSE },
  status: 'pending',
  createdAt: Date.UTC(2026, 2, 1, 10),
});

/** Вызов владельца анкеты (`system`) — как `createCourseWish` в модуле `wish`. */
const FROM_WISH: OperationRef = {
  kind: 'useCase',
  module: 'wish',
  name: 'createCourseWish',
};

/** Запускает анкету курса за респондента модулем Def; возвращает её uuid. */
async function startQuestionnaire(
  bundle: U7App,
  respondentId: string,
): Promise<string> {
  const started = await bundle.apiApp.dispatch(
    QuestionnaireModuleDef,
    StartQuestionnaireUcDef.command({ pool, ownerInfo: { courseId: COURSE } }),
    new SystemCaller(
      FROM_WISH,
      new UserCaller({ ...ACTOR, uuid: respondentId }),
    ),
    testTrace(),
  );
  if (!started.ok) throw new Error('startQuestionnaire не выполнен');

  const list = await bundle.apiApp.dispatch(
    QuestionnaireModuleDef,
    GetQuestionnairesByUserUcDef.command({ userId: respondentId }),
    new UserCaller({ ...ACTOR, uuid: respondentId }),
    testTrace(),
  );
  if (!list.ok) throw new Error('getQuestionnairesByUser не выполнен');
  const [own] = list.value;
  if (own === undefined) throw new Error('анкета респондента не найдена');
  return own.uuid;
}

/** Опубликованный шаг: снимок берёт только published-шаги (висячий шаг пропускается). */
const legacyStep = {
  uuid: STEP,
  moduleId: MODULE,
  kind: 'text',
  description: 'Шаг 1',
  content: 'Текст шага',
  status: 'published',
  createdAt: Date.UTC(2026, 5, 1, 10),
};

/** Курс из файлов — источник снимка для `createStream`. */
async function seedCourse(dbDir: string): Promise<void> {
  await mkdir(join(dbDir, 'courses'), { recursive: true });
  await Bun.write(
    join(dbDir, 'courses', 'modules.json'),
    JSON.stringify([legacyModule]),
  );
  await Bun.write(
    join(dbDir, 'courses', 'lessons.json'),
    JSON.stringify([legacyLesson]),
  );
  await Bun.write(
    join(dbDir, 'courses', 'steps.json'),
    JSON.stringify([legacyStep]),
  );
}

const MENTOR = new UserCaller(
  userSubject({ uuid: ACTOR.uuid, roles: ['GUEST'] }, ['MENTOR']),
);

/** Поток создаёт ментор (Def UC `createStream`); возвращает его uuid. */
async function createStream(bundle: U7App): Promise<string> {
  const created = await bundle.apiApp.dispatch(
    StreamModuleDef,
    CreateStreamUcDef.command({
      title: 'Поток JS-1',
      description: 'Основной поток курса JavaScript',
      moduleId: MODULE,
      startDay: '2099-01-01',
    }),
    MENTOR,
    testTrace(),
  );
  if (!created.ok) throw new Error('createStream не выполнен');
  return created.value.streamId;
}

/** Зачисление студента (Def UC `enrollStudent`): событие публикует UoW `stream`. */
async function enroll(
  bundle: U7App,
  streamId: string,
  userId: string,
): Promise<string> {
  const res = await bundle.apiApp.dispatch(
    StreamModuleDef,
    EnrollStudentUcDef.command({ streamId }),
    new UserCaller({ ...ACTOR, uuid: userId }),
    testTrace(),
  );
  if (!res.ok) throw new Error('enrollStudent не выполнен');
  // Исход `wrong_key` (слово не принято) студента не создаёт
  if (!('studentId' in res.value))
    throw new Error('enrollStudent: слово не принято');
  return res.value.studentId;
}

/** Записи лога операций приложения (`<dbDir>/oplog/*.jsonl`). */
async function oplogRecords(dbDir: string): Promise<OperationRecord[]> {
  const dir = join(dbDir, 'oplog');
  const files = await readdir(dir).catch(() => [] as string[]);
  const lines = await Promise.all(
    files.map(async (f) => (await readFile(join(dir, f), 'utf8')).split('\n')),
  );
  return lines
    .flat()
    .filter((l) => l !== '')
    .map((l) => JSON.parse(l) as OperationRecord);
}

/** Ждёт, пока в логе операций появятся реакции wish с именами `names`. */
async function waitReactions(
  dbDir: string,
  names: readonly string[],
): Promise<string[]> {
  const deadline = Date.now() + 3000;
  let seen: string[] = [];
  while (Date.now() < deadline) {
    seen = (await oplogRecords(dbDir))
      .filter((r) => r.module === 'wish' && r.kind === 'eventReaction')
      .map((r) => r.op);
    if (names.every((n) => seen.includes(n))) break;
    await new Promise((r) => setTimeout(r, 20));
  }
  return seen.sort();
}

describe('U7App: события студента доходят до ER DMG-модуля wish', () => {
  let tmp: TempDir;
  let dir: string;
  let bundle: U7App;
  const CONFIRMED = '44444444-4444-4444-8444-444444444444';
  const ABANDONED = '55555555-5555-4555-8555-555555555555';

  beforeAll(async () => {
    tmp = TempDir.create('u7-app-dmg-');
    dir = tmp.path;
    await mkdir(join(dir, 'wish'), { recursive: true });
    await Bun.write(
      join(dir, 'wish', 'wishes.json'),
      JSON.stringify([
        pendingWish(CONFIRMED, RESPONDENT),
        pendingWish(ABANDONED, QUITTER),
      ]),
    );
    await seedCourse(dir);
    bundle = new U7App(makeEnv(dir), {
      logger: new ConsoleLogger(),
      school: { mentors: [ACTOR.uuid] },
    });
  });

  afterAll(async () => {
    tmp.dispose();
  });

  test('enrollStudent, createStream, startQuestionnaire, handleAction/abandon → fulfillWish, inviteWishers, confirmWish, abandonWish', async () => {
    const streamId = await createStream(bundle);
    await enroll(bundle, streamId, RESPONDENT);

    const completed = await startQuestionnaire(bundle, RESPONDENT);
    const answered = await bundle.apiApp.dispatch(
      QuestionnaireModuleDef,
      HandleActionUcDef.command({
        questionnaireId: completed,
        type: 'callback',
        value: 'yes',
      }),
      new UserCaller({ ...ACTOR, uuid: RESPONDENT }),
      testTrace(),
    );
    expect(answered.ok).toBe(true);

    const abandoned = await startQuestionnaire(bundle, QUITTER);
    const interrupted = await bundle.apiApp.dispatch(
      QuestionnaireModuleDef,
      AbandonUcDef.command({ questionnaireId: abandoned }),
      new UserCaller({ ...ACTOR, uuid: QUITTER }),
      testTrace(),
    );
    expect(interrupted.ok).toBe(true);

    const names = [
      'abandonWish',
      'confirmWish',
      'fulfillWish',
      'inviteWishers',
    ];
    expect(await waitReactions(dir, names)).toEqual(names);

    const rows = JSON.parse(
      await readFile(join(dir, 'wish', 'wishes.json'), 'utf8'),
    ) as Array<{ uuid: string; status: string }>;
    expect(rows.map((r) => [r.uuid, r.status]).sort()).toEqual([
      [CONFIRMED, 'confirmed'],
      [ABANDONED, 'abandoned'],
    ]);
  });
});

// ══ Тема потока: слот порта тем и ER createStreamTopic (Ф6) ══

/** Ждёт запись реакции `op` модуля stream в логе операций (не дольше 3 с). */
async function waitStreamReaction(
  dbDir: string,
  op: string,
): Promise<OperationRecord | undefined> {
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    const found = (await oplogRecords(dbDir)).find(
      (r) => r.module === 'stream' && r.kind === 'eventReaction' && r.op === op,
    );
    if (found) return found;
    await new Promise((r) => setTimeout(r, 20));
  }
  return undefined;
}

describe('U7App: тема потока — слот порта тем', () => {
  let tmp: TempDir;
  let dir: string;

  beforeEach(async () => {
    tmp = TempDir.create('u7-app-topic-');
    dir = tmp.path;
    await seedCourse(dir);
  });

  afterEach(() => {
    tmp.dispose();
  });

  const assemble = () =>
    new U7App(makeEnv(dir), {
      logger: new ConsoleLogger(),
      school: { mentors: [ACTOR.uuid] },
    });
  const streamRows = async () =>
    JSON.parse(
      await readFile(join(dir, 'streams', 'streams.json'), 'utf8'),
    ) as Array<{ topic?: { handle: string } }>;

  test('порт привязан к слоту: createStream → тема создана по названию потока, ссылка записана в поток', async () => {
    const app = assemble();
    const titles: string[] = [];
    app.streamTopics.bind({
      create: async (title) => {
        titles.push(title);
        return ok('-1001234567890:7');
      },
      rename: async () => ok(),
      remove: async () => ok(),
    });

    await createStream(app);
    await waitStreamReaction(dir, 'createStreamTopic');

    expect(titles).toEqual(['Поток JS-1 · 01.01.2099']);
    const [row] = await streamRows();
    expect(row?.topic?.handle).toBe('-1001234567890:7');
  });
});

/** Ждёт `count` записей реакции `op` модуля stream в логе операций (не дольше 3 с). */
async function waitStreamReactions(
  dbDir: string,
  op: string,
  count: number,
): Promise<void> {
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    const found = (await oplogRecords(dbDir)).filter(
      (r) => r.module === 'stream' && r.kind === 'eventReaction' && r.op === op,
    );
    if (found.length >= count) return;
    await new Promise((r) => setTimeout(r, 20));
  }
}

// ══ Нумератор потоков школы (Ф7а) ══

describe('U7App: нумератор потоков — основание школы и файл', () => {
  let tmp: TempDir;
  let dir: string;

  beforeEach(async () => {
    tmp = TempDir.create('u7-app-numerator-');
    dir = tmp.path;
    await seedCourse(dir);
  });

  afterEach(() => {
    tmp.dispose();
  });

  test('два createStream: номера 10 и 11 от основания школы 9; lastNumber 11 — в streams/stream-numerators.json', async () => {
    const app = new U7App(makeEnv(dir), {
      logger: new ConsoleLogger(),
      school: { mentors: [ACTOR.uuid] },
    });
    const file = join(dir, 'streams', 'stream-numerators.json');
    expect(await Bun.file(file).exists()).toBe(false);

    await createStream(app);
    const afterFirst = JSON.parse(await readFile(file, 'utf8')) as Array<{
      lastNumber?: number;
    }>;
    await createStream(app);

    expect(afterFirst.map((r) => r.lastNumber)).toEqual([10]);
    const rows = JSON.parse(await readFile(file, 'utf8')) as Array<{
      lastNumber?: number;
    }>;
    expect(rows).toHaveLength(1);
    expect(rows[0]?.lastNumber).toBe(11);
    // Реакции createStreamTopic пишут в streams.json: дожидаемся обеих
    // до удаления каталога
    await waitStreamReactions(dir, 'createStreamTopic', 2);
  });
});

// ══ Сосуществование: legacy-событие stream → ER кампаний DMG ══

describe('U7App: событие completeStudent доходит до ER createStudentCampaign', () => {
  let tmp: TempDir;
  let dir: string;

  beforeAll(async () => {
    tmp = TempDir.create('u7-app-peer-review-');
    dir = tmp.path;
  });

  afterAll(async () => {
    tmp.dispose();
  });

  test('реакция исполняется (в логе операций); кампания по потоку создана', async () => {
    const bundle = new U7App(makeEnv(dir), {
      logger: new ConsoleLogger(),
      school: { mentors: [ACTOR.uuid] },
    });
    await seedCourse(dir);
    const streamId = await createStream(bundle);
    const studentId = await enroll(
      bundle,
      streamId,
      '77777777-7777-4777-8777-777777777777',
    );
    const activated = await bundle.apiApp.dispatch(
      StreamModuleDef,
      ActivateStreamUcDef.command({ streamId }),
      MENTOR,
      testTrace(),
    );
    expect(activated.ok).toBe(true);
    const completed = await bundle.apiApp.dispatch(
      StreamModuleDef,
      CompleteStudentUcDef.command({
        streamId,
        studentId,
        outcome: 'advanced',
      }),
      new UserCaller(userSubject({ uuid: ACTOR.uuid, roles: ['ADMIN'] })),
      testTrace(),
    );
    expect(completed.ok).toBe(true);

    const deadline = Date.now() + 3000;
    let ran: OperationRecord[] = [];
    while (Date.now() < deadline && ran.length === 0) {
      ran = (await oplogRecords(dir)).filter(
        (r) => r.module === 'peer-review' && r.op === 'createStudentCampaign',
      );
      await new Promise((r) => setTimeout(r, 20));
    }
    expect(ran).toHaveLength(1);
    expect(
      await Bun.file(join(dir, 'peer-review', 'campaigns.json')).exists(),
    ).toBe(true);
  });
});

// ══ Планировщик заданий пакета: start()/stop() (D-71) ══

/** Прогон давно в прошлом: у каждого задания — упущенный запуск (misfire). */
const LONG_AGO: Timestamp = Date.UTC(2026, 0, 1);

/** Задания модулей бота — история прогонов ведётся по их именам (D-71). */
const JOBS = [
  'inactivitySweep',
  'removeStreamTopics',
  'requestGroupReview',
  'sweepAbandonedQuestionnaires',
] as const;

/** Файл истории прогонов приложения (`<dbDir>/jobs/last-runs.json`). */
const lastRunsPath = (dir: string) => join(dir, 'jobs', 'last-runs.json');

/** Записывает историю «все задания упущены» — даты давно в прошлом. */
async function seedLongAgoRuns(dir: string): Promise<void> {
  await mkdir(join(dir, 'jobs'), { recursive: true });
  await Bun.write(
    lastRunsPath(dir),
    JSON.stringify({
      version: 1,
      lastRuns: Object.fromEntries(JOBS.map((name) => [name, LONG_AGO])),
    }),
  );
}

/** История прогонов из файла: имя задания → Timestamp. */
async function readLastRuns(dir: string): Promise<Record<string, number>> {
  const parsed = JSON.parse(await readFile(lastRunsPath(dir), 'utf8')) as {
    lastRuns: Record<string, number>;
  };
  return parsed.lastRuns;
}

/** Ждёт, пока даты всех заданий станут новее `after` (не дольше 3 с). */
async function waitRunsAfter(dir: string, after: Timestamp): Promise<void> {
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    const runs = await readLastRuns(dir);
    if (JOBS.every((name) => (runs[name] ?? 0) > after)) return;
    await new Promise((r) => setTimeout(r, 10));
  }
}

describe('U7App: планировщик заданий', () => {
  let tmp: TempDir;
  let dir: string;

  beforeAll(async () => {
    tmp = TempDir.create('u7-app-jobs-');
    dir = tmp.path;
  });

  afterAll(async () => {
    tmp.dispose();
  });

  test('start() запускает упущенные задания модулей и обновляет историю прогонов', async () => {
    await seedLongAgoRuns(dir);
    const app = new U7App(makeEnv(dir), {
      logger: new ConsoleLogger(),
      jobStartDelayMs: 10,
    });

    app.start();
    await waitRunsAfter(dir, LONG_AGO);
    app.stop();

    const runs = await readLastRuns(dir);
    expect(Object.keys(runs).sort()).toEqual([...JOBS].sort());
    for (const name of JOBS) {
      expect(runs[name] ?? 0).toBeGreaterThan(LONG_AGO);
    }
  });

  test('stop() до стартовой задержки: прогонов нет; после stop() start() снова возможен', async () => {
    await seedLongAgoRuns(dir);
    const before = await readLastRuns(dir);
    const app = new U7App(makeEnv(dir), {
      logger: new ConsoleLogger(),
      jobStartDelayMs: 100,
    });

    app.start();
    app.stop();
    await new Promise((r) => setTimeout(r, 250));
    expect(await readLastRuns(dir)).toEqual(before);

    app.start();
    await waitRunsAfter(dir, LONG_AGO);
    app.stop();

    const runs = await readLastRuns(dir);
    for (const name of JOBS) {
      expect(runs[name] ?? 0).toBeGreaterThan(LONG_AGO);
    }
  });

  test('конструктор планировщик не запускает', async () => {
    await seedLongAgoRuns(dir);
    const before = await readLastRuns(dir);
    new U7App(makeEnv(dir), {
      logger: new ConsoleLogger(),
      jobStartDelayMs: 10,
    });

    await new Promise((r) => setTimeout(r, 100));
    expect(await readLastRuns(dir)).toEqual(before);
  });
});

// ══ Часы корня сборки: заморозка now() действует и на DMG ══

describe('U7App: часы', () => {
  let tmp: TempDir;
  let dir: string;
  let nowSpy: ReturnType<typeof spyOn> | undefined;

  beforeAll(async () => {
    tmp = TempDir.create('u7-app-clock-');
    dir = tmp.path;
  });

  afterEach(() => {
    nowSpy?.mockRestore();
  });

  afterAll(async () => {
    tmp.dispose();
  });

  test('часы U7App следуют now(): запись oplog несёт замороженное время', async () => {
    const frozen = new Date(Date.UTC(2026, 9, 20, 12, 0));
    nowSpy = spyOn(Shared, 'now').mockReturnValue(frozen);
    const app = new U7App(makeEnv(dir), { logger: new ConsoleLogger() });

    const res = await app.apiApp.dispatch(
      UserModuleDef,
      ListUsersUcDef.command({}),
      new UserCaller(ACTOR),
      testTrace(),
    );
    expect(res.ok).toBe(true);

    const records = (await oplogRecords(dir)).filter(
      (r) => r.module === 'user' && r.op === 'listUsers',
    );
    expect(records).toHaveLength(1);
    expect(records[0]?.at).toBe(frozen.getTime());
  });
});
