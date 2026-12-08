import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  CreateReviewUcDef,
  PeerReviewModuleDef,
} from '@u7-scl/domain/peer-review/contract';
import {
  AnswerUcDef,
  GetRespondentViewUcDef,
  QuestionnaireModuleDef,
  type QuestionnairePool,
  StartQuestionnaireUcDef,
} from '@u7-scl/domain/questionnaire/contract';
import {
  CreateStreamUcDef,
  EditStreamUcDef,
  EnrollStudentUcDef,
  GetStreamEnrollmentKeyUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import {
  ListUsersUcDef,
  RegisterGuestUcDef,
  UserModuleDef,
} from '@u7-scl/domain/user/contract';
import { userSubject } from '@u7-scl/domain/user/testing';
import { type OperationRef, SystemCaller, UserCaller } from 'dmg-core';
import type { OperationRecord } from 'dmg-core/app';
import { TempDir, testTrace } from 'dmg-core/testing';
import { ConsoleLogger } from '../src/console-logger';
import { U7App } from '../src/u7-app';
import type { U7AppEnv } from '../src/u7-app.types';

// Сквозная проверка D-86 (F-111): персональные данные не попадают в лог
// операций (`<dbDir>/oplog`). Каталог — временный; значения-метки уникальны,
// поэтому поиск подстроки по сырым строкам JSONL однозначен.

const ADMIN = '10000000-0000-4000-8000-000000000001';
const RESPONDENT = '10000000-0000-4000-8000-000000000002';
const SUBJECT = '10000000-0000-4000-8000-000000000003';
const MENTOR = '10000000-0000-4000-8000-000000000004';
const LEARNER = '10000000-0000-4000-8000-000000000005';
const CAMPAIGN = '20000000-0000-4000-8000-000000000001';
const SCOPE = '20000000-0000-4000-8000-000000000002';
const STREAM = '20000000-0000-4000-8000-000000000003';
const SCHOOL = 'a0000000-0000-4000-8000-000000000001';
const MODULE = '3f2e1d0c-9b8a-4765-8432-10fedcba9876';
const STEP = '33333333-3333-4333-8333-333333333333';
const COURSE = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const T0 = Date.UTC(2026, 5, 1, 10);

/** Кодовое слово: `F.sensitive`, в логе его быть не должно. */
const HIDDEN = {
  enrollmentKey: 'KEY-SECRET-42',
  editedKey: 'EDITED-KEY-SECRET-61',
  createdKey: 'CREATED-KEY-SECRET-73',
};

/** Остальные значения: открыты в записи своей операции (D-124). */
const OPEN = {
  name: 'Секретное-Имя-Гостя',
  nick: 'secret_nick_guest',
  telegramId: 987654321,
  reviewText: 'REVIEW-SECRET-текст-отзыва-ментору',
  answerCode: 'ANSWER-SECRET-code-77',
  clarification: 'CLARIFICATION-SECRET-текст-уточнения-88',
  ownerNote: 'OWNER-SECRET-note-55',
};

const pool: QuestionnairePool = {
  inviteText: 'Приглашаем пройти опрос',
  whyText: 'Это улучшит твои метрики',
  questions: [
    {
      question: 'Единственный вопрос',
      questionCode: 'q1',
      type: 'choice',
      multiple: false,
      answers: [
        { answer: 'Другое', answerCode: OPEN.answerCode, withText: true },
      ],
    },
  ],
};

const snapshot = [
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

const enrollingStream = {
  uuid: STREAM,
  schoolId: SCHOOL,
  title: 'Поток JS-2',
  description: 'Поток с кодовым словом',
  mentorId: MENTOR,
  moduleId: MODULE,
  startDate: T0,
  status: 'enrollment',
  enrollmentKey: HIDDEN.enrollmentKey,
  contentSnapshot: snapshot,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
};

/** Окно отзывов открыто «навсегда»: автор — субъект, адресат — ментор. */
const campaign = {
  uuid: CAMPAIGN,
  context: 'stream_fate',
  scopeId: SCOPE,
  subjectId: SUBJECT,
  expiresAt: Date.UTC(2099, 0, 1),
  participants: [],
  payload: { subjectOutcome: 'completed_passed', mentorId: MENTOR },
  createdAt: T0,
  updatedAt: T0,
  version: 0,
};

/** Опубликованный модуль и урок на диске — снимок для `createStream`. */
const courseFiles = {
  modules: [
    {
      uuid: MODULE,
      title: 'Основы JS',
      description: 'Синтаксис языка',
      authorId: MENTOR,
      status: 'published',
      projects: [
        {
          uuid: snapshot[0]?.projectId,
          title: 'Введение',
          status: 'published',
          lessonIds: [snapshot[0]?.lessons[0]?.lessonId],
        },
      ],
      createdAt: T0,
    },
  ],
  lessons: [
    {
      uuid: snapshot[0]?.lessons[0]?.lessonId,
      moduleId: MODULE,
      title: 'Урок 1',
      status: 'published',
      createdAt: T0,
      stepIds: [STEP],
      mentorStepIds: [],
    },
  ],
  steps: [
    {
      uuid: STEP,
      moduleId: MODULE,
      kind: 'text',
      description: 'Шаг 1',
      content: 'Текст шага',
      status: 'published',
      createdAt: T0,
    },
  ],
};

const env = (dbDir: string): U7AppEnv => ({
  mode: 'test',
  dbDir,
  communityGroup: { id: 1, url: 'https://t.me/test-comm' },
  studentGroup: { id: 2, inviteUrl: 'https://t.me/test-stud' },
});

const FROM_WISH: OperationRef = {
  kind: 'useCase',
  module: 'wish',
  name: 'createCourseWish',
};

/** Сырые строки лога операций приложения (`<dbDir>/oplog/*.jsonl`). */
async function oplogLines(dbDir: string): Promise<string[]> {
  const dir = join(dbDir, 'oplog');
  const files = await readdir(dir).catch(() => [] as string[]);
  const lines = await Promise.all(
    files.map(async (f) => (await readFile(join(dir, f), 'utf8')).split('\n')),
  );
  return lines.flat().filter((l) => l !== '');
}

const parsed = (lines: readonly string[]) =>
  lines.map((l) => JSON.parse(l) as OperationRecord);

describe('U7App: лог операций — кодовое слово скрыто, остальное открыто (D-124)', () => {
  let tmp: TempDir;
  let dir: string;
  let lines: string[];

  beforeAll(async () => {
    tmp = TempDir.create('u7-app-oplog-');
    dir = tmp.path;
    await mkdir(join(dir, 'streams'), { recursive: true });
    await mkdir(join(dir, 'peer-review'), { recursive: true });
    await mkdir(join(dir, 'courses'), { recursive: true });
    for (const [file, rows] of Object.entries(courseFiles)) {
      await Bun.write(
        join(dir, 'courses', `${file}.json`),
        JSON.stringify(rows),
      );
    }
    await Bun.write(
      join(dir, 'streams', 'streams.json'),
      JSON.stringify([enrollingStream]),
    );
    await Bun.write(join(dir, 'streams', 'students.json'), '[]');
    await Bun.write(
      join(dir, 'peer-review', 'campaigns.json'),
      JSON.stringify([campaign]),
    );
    const app = new U7App(env(dir), { logger: new ConsoleLogger() });
    const admin = new UserCaller(
      userSubject({ uuid: ADMIN, roles: ['ADMIN'] }),
    );

    const registerInput = {
      telegramId: OPEN.telegramId,
      name: OPEN.name,
      nick: OPEN.nick,
    };
    const registered = await app.apiApp.dispatch(
      UserModuleDef,
      RegisterGuestUcDef.command(registerInput),
      admin,
      testTrace(),
    );
    if (!registered.ok) throw new Error('registerGuest не выполнен');
    // Повтор — отказ TELEGRAM_ID_TAKEN с telegramId в payload.
    await app.apiApp.dispatch(
      UserModuleDef,
      RegisterGuestUcDef.command(registerInput),
      admin,
      testTrace(),
    );
    await app.apiApp.dispatch(
      UserModuleDef,
      ListUsersUcDef.command({ name: OPEN.name }),
      admin,
      testTrace(),
    );

    const respondent = new SystemCaller(
      FROM_WISH,
      new UserCaller(userSubject({ uuid: RESPONDENT, roles: ['GUEST'] })),
    );
    const started = await app.apiApp.dispatch(
      QuestionnaireModuleDef,
      StartQuestionnaireUcDef.command({
        pool,
        ownerInfo: { courseId: COURSE, note: OPEN.ownerNote },
      }),
      respondent,
      testTrace(),
    );
    if (!started.ok) throw new Error('startQuestionnaire не выполнен');
    const questionnaireId = parsed(await oplogLines(dir))
      .flatMap((r) => r.writes ?? [])
      .find((w) => w.aggregate.includes('questionnaire'))?.uuid;
    if (questionnaireId === undefined) throw new Error('нет записи анкеты');
    // Выбор «Другое» включает шаг уточнения; вид читается на шаге; текст
    // уточнения — вторым `answer`, он же завершает анкету.
    const asRespondent = new UserCaller(
      userSubject({ uuid: RESPONDENT, roles: ['GUEST'] }),
    );
    await app.apiApp.dispatch(
      QuestionnaireModuleDef,
      AnswerUcDef.command({
        questionnaireId,
        questionCode: 'q1',
        answer: OPEN.answerCode,
      }),
      asRespondent,
      testTrace(),
    );
    await app.apiApp.dispatch(
      QuestionnaireModuleDef,
      GetRespondentViewUcDef.command({ questionnaireId }),
      asRespondent,
      testTrace(),
    );
    await app.apiApp.dispatch(
      QuestionnaireModuleDef,
      AnswerUcDef.command({
        questionnaireId,
        questionCode: 'q1',
        answer: OPEN.clarification,
      }),
      asRespondent,
      testTrace(),
    );

    await app.apiApp.dispatch(
      PeerReviewModuleDef,
      CreateReviewUcDef.command({
        campaignId: CAMPAIGN,
        recipientId: MENTOR,
        text: OPEN.reviewText,
      }),
      new UserCaller(userSubject({ uuid: SUBJECT, roles: ['SUBSCRIBER'] })),
      testTrace(),
    );

    await app.apiApp.dispatch(
      StreamModuleDef,
      EnrollStudentUcDef.command({
        streamId: STREAM,
        enrollmentKey: HIDDEN.enrollmentKey,
      }),
      new UserCaller(userSubject({ uuid: LEARNER, roles: ['SUBSCRIBER'] })),
      testTrace(),
    );

    // Слово потока: чтение (выход), правка (вход) и создание (вход) —
    // метка `F.sensitive` скрывает значение в логе во всех трёх местах.
    await app.apiApp.dispatch(
      StreamModuleDef,
      GetStreamEnrollmentKeyUcDef.command({ streamId: STREAM }),
      admin,
      testTrace(),
    );
    await app.apiApp.dispatch(
      StreamModuleDef,
      EditStreamUcDef.command({
        streamId: STREAM,
        enrollmentKey: HIDDEN.editedKey,
      }),
      admin,
      testTrace(),
    );
    await app.apiApp.dispatch(
      StreamModuleDef,
      CreateStreamUcDef.command({
        title: 'Поток JS-3',
        description: 'Поток с кодовым словом',
        moduleId: MODULE,
        startDate: Date.UTC(2099, 0, 1, 14),
        enrollmentKey: HIDDEN.createdKey,
      }),
      new UserCaller(
        userSubject({ uuid: MENTOR, roles: ['GUEST'] }, ['MENTOR']),
      ),
      testTrace(),
    );

    lines = await oplogLines(dir);
  });

  afterAll(() => {
    tmp.dispose();
  });

  test('лог не пуст: записаны все прогнанные операции', () => {
    const ops = parsed(lines).map((r) => `${r.module}.${r.op}`);
    for (const op of [
      'user.registerGuest',
      'user.listUsers',
      'questionnaire.startQuestionnaire',
      'questionnaire.answer',
      'questionnaire.getRespondentView',
      'peer-review.createReview',
      'stream.enrollStudent',
      'stream.getStreamEnrollmentKey',
      'stream.editStream',
      'stream.createStream',
    ]) {
      expect(ops, op).toContain(op);
    }
  });

  test('отказ registerGuest (TELEGRAM_ID_TAKEN) в логе есть', () => {
    const failed = parsed(lines).find(
      (r) =>
        r.op === 'registerGuest' &&
        !r.result.ok &&
        r.result.error.code === 'USER_TELEGRAM_ID_TAKEN',
    );
    expect(failed).toBeDefined();
  });

  test('операции прогона успешны (кроме повтора регистрации)', () => {
    const failed = parsed(lines).filter(
      (r) => !r.result.ok && r.op !== 'registerGuest',
    );
    expect(failed.map((r) => `${r.module}.${r.op}`)).toEqual([]);
  });

  test.each([
    { what: 'ключ зачисления', value: HIDDEN.enrollmentKey },
    { what: 'новое слово в правке потока', value: HIDDEN.editedKey },
    { what: 'слово при создании потока', value: HIDDEN.createdKey },
  ])('в строках JSONL нет (кодовое слово): $what', ({ value }) => {
    for (const line of lines) expect(line).not.toContain(value);
  });

  test("вход enrollStudent: enrollmentKey — '[redacted]'", () => {
    const enroll = parsed(lines).find((r) => r.op === 'enrollStudent');
    expect(
      (enroll?.input as { enrollmentKey?: unknown } | undefined)?.enrollmentKey,
    ).toBe('[redacted]');
  });

  // Принцип открытых данных (D-124 dmg-core): метка `F.sensitive` — только у
  // кодового слова; остальное открыто в записях своей операции.
  test.each([
    { what: 'имя гостя', op: 'registerGuest', value: OPEN.name },
    { what: 'ник гостя', op: 'registerGuest', value: OPEN.nick },
    {
      what: 'telegramId',
      op: 'registerGuest',
      value: String(OPEN.telegramId),
    },
    { what: 'текст отзыва', op: 'createReview', value: OPEN.reviewText },
    {
      what: 'ownerInfo анкеты',
      op: 'startQuestionnaire',
      value: OPEN.ownerNote,
    },
    { what: 'код ответа анкеты', op: 'answer', value: OPEN.answerCode },
    {
      what: 'текст уточнения к «Другое»',
      op: 'answer',
      value: OPEN.clarification,
    },
  ])('в записях $op открыто: $what', ({ op, value }) => {
    const own = lines.filter((l) => l.includes(`"op":"${op}"`));
    expect(own.some((l) => l.includes(value))).toBe(true);
  });
});

describe('U7App: срок хранения лога операций', () => {
  let tmp: TempDir;
  let dir: string;

  beforeAll(() => {
    tmp = TempDir.create('u7-app-oplog-retain-');
    dir = tmp.path;
  });

  afterAll(() => {
    tmp.dispose();
  });

  test('retainDays: 90 — файл старше 90 дней удаляется, свежий остаётся', async () => {
    const dayFile = (ago: number) =>
      `${new Date(Date.now() - ago * 86_400_000).toISOString().slice(0, 10)}.jsonl`;
    const oplog = join(dir, 'oplog');
    await mkdir(oplog, { recursive: true });
    const stale = dayFile(120);
    const fresh = dayFile(10);
    const row = JSON.stringify({
      at: 1,
      module: 'm',
      op: 'o',
      kind: 'useCase',
    });
    await Bun.write(join(oplog, stale), `${row}\n`);
    await Bun.write(join(oplog, fresh), `${row}\n`);

    const app = new U7App(env(dir), { logger: new ConsoleLogger() });
    await app.apiApp.dispatch(
      UserModuleDef,
      ListUsersUcDef.command({}),
      new UserCaller(userSubject({ uuid: ADMIN, roles: ['ADMIN'] })),
      testTrace(),
    );

    const files = await readdir(oplog);
    expect(files).not.toContain(stale);
    expect(files).toContain(fresh);
  });
});
