import type { QuestionnaireState } from '@o-scl/domain/questionnaire';
import { QuestionnaireAr } from '@o-scl/domain/questionnaire';
import { expectOk, RepoContract, testUuid } from 'dmg-core/testing';
import type { QuestionnaireRepo } from '../questionnaire/questionnaire.repo';
import { QuestionnaireRepoFake } from '../questionnaire/questionnaire.repo.fake';
import { QuestionnaireJsonRepo } from './questionnaire.json-repo';

const USER = '11111111-1111-4111-8111-111111111111';
const OTHER_USER = '22222222-2222-4222-8222-222222222222';
const COURSE = 'c-1';
const HOUR = 60 * 60 * 1000;
const T0 = Date.UTC(2026, 5, 1, 10);
const NOW = T0 + 10 * HOUR;
const IDLE_MS = 6 * HOUR;
const U1 = testUuid(1);
const U2 = testUuid(2);
const U3 = testUuid(3);
const U4 = testUuid(4);
const U5 = testUuid(5);
const U6 = testUuid(6);
const ABSENT = testUuid(9);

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
    {
      question: 'Q2',
      questionCode: 'q2',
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

const standard = (
  uuid: string,
  { respondentId = USER, at = T0 }: { respondentId?: string; at?: number } = {},
) =>
  expectOk(
    QuestionnaireAr.createStandard(
      {
        uuid,
        respondentId,
        pool: standardPool(),
        ownerInfo: { courseId: COURSE },
      },
      at,
    ),
  );

const likert = (uuid: string, at = T0) =>
  expectOk(
    QuestionnaireAr.createLikert(
      {
        uuid,
        respondentId: USER,
        pool: likertPool(),
        ownerInfo: { context: 'module_completed' },
      },
      at,
    ),
  );

const row = (ar: QuestionnaireAr) => ar.snapshot();

const abandoned = (uuid: string) => {
  const ar = standard(uuid);
  expectOk(ar.abandon(T0 + 1000, 'by_user'));
  return row(ar);
};

const completed = (uuid: string) => {
  const ar = standard(uuid);
  expectOk(ar.answer(T0 + 1000, { questionCode: 'q1', answer: 'a' }));
  expectOk(ar.answer(T0 + 2000, { questionCode: 'q2', answer: 'b' }));
  return row(ar);
};

/** Ответ час назад: `updatedAt` свежий, а `createdAt` — старый. */
const touched = (uuid: string) => {
  const ar = standard(uuid);
  expectOk(ar.answer(NOW - HOUR, { questionCode: 'q1', answer: 'a' }));
  return row(ar);
};

/** Likert-анкета, начатая по приглашению: в работе. */
const likertStarted = (uuid: string) => {
  const ar = likert(uuid);
  expectOk(ar.start(T0 + 1000));
  return row(ar);
};

const IN_PROGRESS_ROWS = (): QuestionnaireState[] => [
  row(standard(U1)),
  row(likert(U2)),
  completed(U3),
  abandoned(U4),
  likertStarted(U5),
];

const RESPONDENT_ROWS = (): QuestionnaireState[] => [
  row(standard(U1)),
  row(likert(U2)),
  row(standard(U3, { respondentId: OTHER_USER })),
];

const FILTER_ROWS = (): QuestionnaireState[] => [
  row(standard(U1)),
  row(likert(U2)),
];

const IDLE_ROWS = (): QuestionnaireState[] => [
  row(standard(U1)),
  row(likert(U2)),
  completed(U3),
  abandoned(U4),
  row(standard(U5, { at: NOW - HOUR })),
  touched(U6),
];

const idle = (at = NOW, kinds?: readonly QuestionnaireState['kind'][]) => ({
  idleMs: IDLE_MS,
  at,
  ...(kinds !== undefined ? { kinds } : {}),
});

new RepoContract<QuestionnaireAr, QuestionnaireState, QuestionnaireRepo>({
  name: 'QuestionnaireJsonRepo',
  real: (path) => new QuestionnaireJsonRepo(path),
  fake: () => new QuestionnaireRepoFake(),
  sample: (uuid) => standard(uuid),
  restore: QuestionnaireAr.restore,
  queries: [
    {
      name: 'findByRespondent',
      rows: RESPONDENT_ROWS(),
      ask: (repo) => repo.findByRespondent(USER),
      expect: [U1, U2],
    },
    {
      name: 'findByRespondent: другой респондент',
      rows: RESPONDENT_ROWS(),
      ask: (repo) => repo.findByRespondent(OTHER_USER),
      expect: [U3],
    },
    {
      name: 'findByRespondent: неизвестный респондент',
      rows: RESPONDENT_ROWS(),
      ask: (repo) => repo.findByRespondent(ABSENT),
      expect: [],
    },
    {
      name: 'findByRespondent: kind',
      rows: FILTER_ROWS(),
      ask: (repo) => repo.findByRespondent(USER, { kind: 'likert' }),
      expect: [U2],
    },
    {
      name: 'findByRespondent: courseId',
      rows: FILTER_ROWS(),
      ask: (repo) => repo.findByRespondent(USER, { courseId: COURSE }),
      expect: [U1],
    },
    {
      name: 'findByRespondent: courseId + kind',
      rows: FILTER_ROWS(),
      ask: (repo) =>
        repo.findByRespondent(USER, { courseId: COURSE, kind: 'likert' }),
      expect: [],
    },
    {
      name: 'findByRespondent: status + kind',
      rows: FILTER_ROWS(),
      ask: (repo) =>
        repo.findByRespondent(USER, {
          status: 'in_progress',
          kind: 'standard',
        }),
      expect: [U1],
    },
    {
      name: 'findByRespondent: status',
      rows: FILTER_ROWS(),
      ask: (repo) => repo.findByRespondent(USER, { status: 'completed' }),
      expect: [],
    },
    {
      name: 'findIdle',
      rows: IDLE_ROWS(),
      ask: (repo) => repo.findIdle(idle()),
      expect: [U1, U2],
      order: 'any',
    },
    {
      name: 'findIdle: kinds',
      rows: FILTER_ROWS(),
      ask: (repo) => repo.findIdle(idle(NOW, ['standard'])),
      expect: [U1],
      order: 'any',
    },
    {
      name: 'findInProgress',
      rows: IN_PROGRESS_ROWS(),
      ask: (repo) => repo.findInProgress(),
      expect: [U1, U5],
      order: 'any',
    },
    {
      name: 'findInProgress: kinds',
      rows: IN_PROGRESS_ROWS(),
      ask: (repo) => repo.findInProgress(['standard']),
      expect: [U1],
      order: 'any',
    },
  ],
}).describe();
