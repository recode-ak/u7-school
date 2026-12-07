import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import {
  QuestionnaireAr,
  type QuestionnaireState,
} from '@u7-scl/domain/questionnaire';
import { expectOk, TempDir } from 'dmg-core/testing';
import { QuestionnaireJsonRepo } from './questionnaire.json-repo';

// Репозиторий анкет (`<dbDir>/questionnaires/questionnaires.json`). Перенос
// `infra/db/questionnaire-json-repo.test.ts` и `questionnaire-repo-idle.test.ts`
// (`getIdle` → `findIdle`) + контракт новой записи: нет
// `updatedAt` → `createdAt`, нет `version` → 0, round-trip обеих веток `kind`,
// невалидная запись — исключение, файл цел; запись с непустым `draftAnswers`
// читается и принимает `answer`. `getActive` не переносится (Т18).
// Каталог — временный, живые данные не читаются.

let tmpDir: TempDir;
beforeAll(() => {
  tmpDir = TempDir.create('questionnaire-json-repo-test-');
});
afterAll(() => tmpDir.dispose());

const HOUR = 60 * 60 * 1000;
const T0 = Date.UTC(2026, 5, 1, 10);
const USER = '11111111-1111-4111-8111-111111111111';
const OTHER_USER = '22222222-2222-4222-8222-222222222222';
const filePath = (name: string) => tmpDir.file(name);

const standardPool = () => ({
  inviteText: 'Приглашение',
  questions: [
    {
      question: 'Q1',
      questionCode: 'q1',
      type: 'choice' as const,
      multiple: false,
      answers: [
        { answer: 'A', answerCode: 'a' },
        { answer: 'B', answerCode: 'b' },
      ],
    },
  ],
});
const likertPool = () => ({
  questions: [
    {
      questionCode: 'lq1',
      question: 'Q1',
      likertMapping: { category: 'C', subcategory: 'S', weight: 1 },
    },
  ],
});

const makeStandard = (extra: { respondentId?: string; at?: number } = {}) =>
  expectOk(
    QuestionnaireAr.createStandard(
      {
        uuid: crypto.randomUUID(),
        respondentId: extra.respondentId ?? USER,
        pool: standardPool(),
        ownerInfo: { courseId: 'c-1' },
      },
      extra.at ?? T0,
    ),
  );
const makeLikert = (at = T0) =>
  expectOk(
    QuestionnaireAr.createLikert(
      {
        uuid: crypto.randomUUID(),
        respondentId: USER,
        pool: likertPool(),
        ownerInfo: { context: 'module_completed' },
      },
      at,
    ),
  );

async function repoWith(name: string, rows: unknown[]) {
  const path = filePath(name);
  await Bun.write(path, JSON.stringify(rows));
  return { repo: new QuestionnaireJsonRepo(path), path };
}

const record = (uuid: string, extra: Record<string, unknown> = {}) => ({
  kind: 'standard',
  uuid,
  respondentId: USER,
  status: 'in_progress',
  currentQuestionCode: 'q1',
  draftAnswers: {},
  answers: [
    {
      questionCode: 'q0',
      answerCode: 'a',
      answeredAt: Date.UTC(2026, 5, 1, 10, 30),
    },
  ],
  questionPool: standardPool(),
  ownerInfo: { courseId: 'c-1' },
  createdAt: T0,
  completedAt: null,
  ...extra,
});

describe('QuestionnaireJsonRepo — save и findById', () => {
  test('round-trip обычной анкеты: сохранённая читается тем же состоянием', async () => {
    const repo = new QuestionnaireJsonRepo(filePath('roundtrip-standard.json'));
    const ar = makeStandard();
    await repo.save(ar);
    expect((await repo.findById(ar.uuid))?.snapshot()).toEqual(ar.snapshot());
  });

  test('round-trip likert-анкеты (ветка kind)', async () => {
    const repo = new QuestionnaireJsonRepo(filePath('roundtrip-likert.json'));
    const ar = makeLikert();
    await repo.save(ar);
    const found = (await repo.findById(ar.uuid))?.snapshot();
    expect(found).toEqual(ar.snapshot());
    expect(found?.kind).toBe('likert');
  });

  test('findById несуществующей — undefined, файл не создаётся', async () => {
    const path = filePath('missing.json');
    const repo = new QuestionnaireJsonRepo(path);
    expect(await repo.findById(crypto.randomUUID())).toBeUndefined();
    expect(await Bun.file(path).exists()).toBe(false);
  });
});

describe('QuestionnaireJsonRepo — записи без version', () => {
  test('нет updatedAt и version → updatedAt = createdAt, version = 0; даты ответов как есть', async () => {
    const id = crypto.randomUUID();
    const { repo } = await repoWith('record.json', [record(id)]);
    const state = (await repo.findById(id))?.snapshot();
    expect(state).toMatchObject({
      uuid: id,
      createdAt: T0,
      updatedAt: T0,
      version: 0,
      completedAt: null,
    });
    expect(state?.answers[0]?.answeredAt).toBe(Date.UTC(2026, 5, 1, 10, 30));
  });

  test('запись без version после перехода сохраняется с version 1, соседние целы', async () => {
    const id = crypto.randomUUID();
    const neighbour = crypto.randomUUID();
    const { repo, path } = await repoWith('record-transition.json', [
      record(id),
      record(neighbour),
    ]);

    const loaded = await repo.findById(id);
    if (!loaded) throw new Error('анкета не найдена');
    expectOk(loaded.abandon(T0 + 5000, 'timeout'));
    await repo.save(loaded);

    const rows = JSON.parse(
      await Bun.file(path).text(),
    ) as QuestionnaireState[];
    expect(rows.find((r) => r.uuid === id)).toMatchObject({
      status: 'abandoned',
      abandonReason: 'timeout',
      version: 1,
      createdAt: T0,
    });
    expect((await repo.findById(neighbour))?.snapshot().createdAt).toBe(T0);
  });
});

describe('QuestionnaireJsonRepo — findByRespondent', () => {
  test('фильтрует по респонденту, порядок — как в файле', async () => {
    const repo = new QuestionnaireJsonRepo(filePath('by-respondent.json'));
    const a = makeStandard();
    const b = makeStandard({ respondentId: OTHER_USER });
    const c = makeLikert();
    for (const ar of [a, b, c]) await repo.save(ar);

    expect((await repo.findByRespondent(USER)).map((q) => q.uuid)).toEqual([
      a.uuid,
      c.uuid,
    ]);
    expect(
      (await repo.findByRespondent(OTHER_USER)).map((q) => q.uuid),
    ).toEqual([b.uuid]);
    expect(await repo.findByRespondent(crypto.randomUUID())).toEqual([]);
  });
});

describe('QuestionnaireJsonRepo — findByRespondent с фильтром', () => {
  test('status, kind, courseId сочетаются через «и»; likert без курса отсеивается по courseId', async () => {
    const repo = new QuestionnaireJsonRepo(
      filePath('by-respondent-filter.json'),
    );
    const a = makeStandard();
    const c = makeLikert();
    for (const ar of [a, c]) await repo.save(ar);
    const ids = async (f: object) =>
      (await repo.findByRespondent(USER, f)).map((q) => q.uuid);

    expect(await ids({ kind: 'likert' })).toEqual([c.uuid]);
    expect(await ids({ courseId: 'c-1' })).toEqual([a.uuid]);
    expect(await ids({ courseId: 'c-1', kind: 'likert' })).toEqual([]);
    expect(await ids({ status: a.view().status, kind: 'standard' })).toEqual([
      a.uuid,
    ]);
    expect(await ids({ status: 'completed' })).toEqual([]);
  });
});

describe('QuestionnaireJsonRepo — findIdle (брошенные анкеты)', () => {
  const NOW = T0 + 10 * HOUR;
  const stored = (name: string, ...ars: QuestionnaireAr[]) => {
    const repo = new QuestionnaireJsonRepo(filePath(name));
    return Promise.all(ars.map((ar) => repo.save(ar))).then(() => repo);
  };
  const idle = (repo: QuestionnaireJsonRepo, p: object = {}) =>
    repo.findIdle({ idleMs: 6 * HOUR, at: NOW, ...p });

  test('незавершённые с простоем ≥ порога: и in_progress, и invited', async () => {
    const repo = await stored(
      'idle-both.json',
      makeStandard({ at: T0 }),
      makeLikert(T0),
    );
    expect(await idle(repo)).toHaveLength(2);
  });

  test('не возвращает completed и abandoned', async () => {
    const done = makeStandard();
    expectOk(done.abandon(T0 + 1, 'by_user'));
    const repo = await stored('idle-finished.json', done);
    expect(await idle(repo)).toEqual([]);
  });

  test('не возвращает анкеты с простоем меньше порога', async () => {
    const repo = await stored(
      'idle-fresh.json',
      makeStandard({ at: NOW - HOUR }),
    );
    expect(await idle(repo)).toEqual([]);
  });

  test('простой считается от updatedAt, а не от createdAt', async () => {
    const touched = makeStandard({ at: T0 });
    expectOk(
      touched.handleAction(NOW - HOUR, { type: 'callback', value: 'a' }),
    );
    const stale = makeStandard({ at: T0 });
    const repo = await stored('idle-updated.json', touched, stale);
    expect((await idle(repo)).map((q) => q.uuid)).toEqual([stale.uuid]);
  });

  test('запись без updatedAt: точка отсчёта createdAt', async () => {
    const id = crypto.randomUUID();
    const { repo } = await repoWith('idle-record.json', [
      record(id, { createdAt: T0 }),
    ]);
    expect((await idle(repo)).map((q) => q.uuid)).toEqual([id]);
  });

  test('kinds фильтрует вид анкеты; без kinds — все виды', async () => {
    const repo = await stored(
      'idle-kinds.json',
      makeStandard({ at: T0 }),
      makeLikert(T0),
    );
    const only = await idle(repo, { kinds: ['standard'] });
    expect(only.map((q) => q.snapshot().kind)).toEqual(['standard']);
    expect(await idle(repo)).toHaveLength(2);
  });
});

describe('QuestionnaireJsonRepo — битая запись', () => {
  test('невалидная запись в файле — исключение при чтении, файл не перезаписан', async () => {
    const id = crypto.randomUUID();
    const { repo, path } = await repoWith('invalid.json', [
      record(id),
      { invalid: 'data' },
    ]);
    const before = await Bun.file(path).text();

    await expect(repo.findById(id)).rejects.toThrow();
    await expect(repo.findByRespondent(USER)).rejects.toThrow();
    await expect(repo.save(makeStandard())).rejects.toThrow();

    expect(await Bun.file(path).text()).toBe(before);
  });
});

describe('QuestionnaireJsonRepo — запись с черновиком', () => {
  const likertRecord = (uuid: string) => ({
    kind: 'likert',
    uuid,
    respondentId: USER,
    status: 'in_progress',
    currentQuestionCode: 'lq1',
    draftAnswers: { lq1: '3' },
    answers: [],
    questionPool: likertPool(),
    ownerInfo: { context: 'module_completed' },
    createdAt: T0,
    completedAt: null,
  });
  const withDrafts = async (name: string) => {
    const standardId = crypto.randomUUID();
    const likertId = crypto.randomUUID();
    const rows = [
      record(standardId, { draftAnswers: { q1: 'a' } }),
      likertRecord(likertId),
    ];
    const { repo, path } = await repoWith(name, rows);
    return { repo, path, standardId, likertId };
  };

  test('файл с записями обоих видов и непустым draftAnswers читается', async () => {
    const { repo, standardId, likertId } = await withDrafts('draft-read.json');
    const standard = await repo.findById(standardId);
    const likert = await repo.findById(likertId);

    expect(standard?.snapshot()).toMatchObject({
      kind: 'standard',
      draftAnswers: { q1: 'a' },
    });
    expect(likert?.snapshot()).toMatchObject({
      kind: 'likert',
      draftAnswers: { lq1: '3' },
    });
  });

  test('answer поверх записи с черновиком: ответ записан, черновик цел, чтение заново без потерь', async () => {
    const { repo, path, standardId, likertId } =
      await withDrafts('draft-answer.json');
    const likertBefore = (await repo.findById(likertId))?.snapshot();

    const loaded = await repo.findById(standardId);
    if (!loaded) throw new Error('анкета не найдена');
    expectOk(loaded.answer(T0 + 5000, { questionCode: 'q1', answer: 'a' }));
    await repo.save(loaded);

    const reread = new QuestionnaireJsonRepo(path);
    expect((await reread.findById(standardId))?.snapshot()).toMatchObject({
      status: 'completed',
      completedAt: T0 + 5000,
      currentQuestionCode: null,
      draftAnswers: { q1: 'a' },
      version: 1,
      answers: [
        { questionCode: 'q0', answerCode: 'a' },
        { questionCode: 'q1', answerCode: 'a', answeredAt: T0 + 5000 },
      ],
    });
    expect((await reread.findById(likertId))?.snapshot()).toEqual(likertBefore);
  });

  test('answer на likert-записи с черновиком: балл записан, черновик цел', async () => {
    const { repo, path, likertId } = await withDrafts('draft-likert.json');

    const loaded = await repo.findById(likertId);
    if (!loaded) throw new Error('анкета не найдена');
    expectOk(loaded.answer(T0 + 5000, { questionCode: 'lq1', answer: '4' }));
    await repo.save(loaded);

    expect(
      (await new QuestionnaireJsonRepo(path).findById(likertId))?.snapshot(),
    ).toMatchObject({
      kind: 'likert',
      status: 'completed',
      draftAnswers: { lq1: '3' },
      answers: [
        { questionCode: 'lq1', answerCode: '4', answeredAt: T0 + 5000 },
      ],
    });
  });
});
