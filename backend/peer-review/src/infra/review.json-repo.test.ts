import { describe, expect, test } from 'bun:test';
import type { ReviewState } from '@u7-scl/domain/peer-review';
import { ReviewAr } from '@u7-scl/domain/peer-review';
import { VersionConflict } from 'dmg-core/app';
import { expectOk, RepoContract, testUuid, useTempDir } from 'dmg-core/testing';
import type { ReviewRepo } from '../review/review.repo';
import { ReviewRepoFake } from '../review/review.repo.fake';
import { ReviewJsonRepo } from './review.json-repo';

const SCOPE = '11111111-1111-4111-8111-111111111111';
const SCOPE2 = '11111111-1111-4111-8111-111111111112';
const SCOPE3 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb09';
const ALICE = '22222222-2222-4222-8222-222222222222';
const BOB = '24444444-4444-4444-8444-444444444444';
const MENTOR = '33333333-3333-4333-8333-333333333333';
const AUTHOR2 = 'cccccccc-cccc-4ccc-8ccc-cccccccccc02';
const CAMPAIGN_A = '3aaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const CAMPAIGN_B = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02';
const T0 = Date.UTC(2026, 8, 20, 10);
const TEXT = 'Крепкий напарник по паре, всё получалось.';
const U1 = testUuid(1);
const U2 = testUuid(2);
const U3 = testUuid(3);
const U4 = testUuid(4);
const ABSENT = testUuid(9);

const sample = (uuid: string) =>
  expectOk(
    ReviewAr.create(
      {
        uuid,
        campaignId: CAMPAIGN_A,
        scopeId: SCOPE,
        authorId: ALICE,
        direction: 'student_mentor',
        authorOutcome: 'completed_passed',
        // Адресат — uuid отзыва: пара (кампания, автор, адресат) уникальна на
        // записи, а контракту в одном файле нужны два разных агрегата.
        recipientId: uuid,
        text: TEXT,
      },
      T0,
    ),
  );

const row = (uuid: string, over: Partial<ReviewState> = {}): ReviewState => ({
  uuid,
  scopeId: SCOPE,
  campaignId: CAMPAIGN_A,
  authorId: ALICE,
  direction: 'student_mentor',
  authorOutcome: 'completed_passed',
  recipientId: MENTOR,
  text: TEXT,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
  ...over,
});

const rows = (): ReviewState[] => [
  row(U1),
  row(U2, {
    scopeId: SCOPE2,
    authorId: AUTHOR2,
    direction: 'student_student',
    recipientId: BOB,
  }),
  row(U3, {
    campaignId: CAMPAIGN_B,
    direction: 'student_student',
    recipientId: BOB,
  }),
  row(U4, { scopeId: SCOPE3 }),
];

new RepoContract<ReviewAr, ReviewState, ReviewRepo>({
  name: 'ReviewJsonRepo',
  real: (path) => new ReviewJsonRepo(path),
  fake: () => new ReviewRepoFake(),
  sample,
  restore: ReviewAr.restore,
  queries: [
    {
      name: 'findByPair',
      rows: [
        row(U1),
        row(U2, { recipientId: BOB }),
        row(U3, { authorId: AUTHOR2 }),
      ],
      ask: async (repo) => {
        const ar = await repo.findByPair(CAMPAIGN_A, ALICE, MENTOR);
        return ar ? [ar] : [];
      },
      expect: [U1],
    },
    {
      name: 'findByCampaignAndAuthor',
      rows: [
        row(U1),
        row(U2, { recipientId: BOB }),
        row(U3, { authorId: AUTHOR2 }),
        row(U4, { campaignId: CAMPAIGN_B }),
      ],
      ask: (repo) => repo.findByCampaignAndAuthor(CAMPAIGN_A, ALICE),
      expect: [U1, U2],
      order: 'any',
    },
    {
      name: 'findByScope',
      rows: [
        row(U1),
        row(U2, { scopeId: SCOPE2, authorId: AUTHOR2 }),
        row(U3, { campaignId: CAMPAIGN_B }),
      ],
      ask: (repo) => repo.findByScope(SCOPE),
      expect: [U1, U3],
      order: 'any',
    },
    {
      name: 'findByScopes',
      rows: rows(),
      ask: (repo) => repo.findByScopes([SCOPE, SCOPE2]),
      expect: [U1, U2, U3],
      order: 'any',
      on: 'real',
    },
    {
      name: 'findByScopes: direction',
      rows: rows(),
      ask: (repo) =>
        repo.findByScopes([SCOPE, SCOPE2], { direction: 'student_student' }),
      expect: [U2, U3],
      order: 'any',
      on: 'real',
    },
    {
      name: 'findByScopes: recipientId',
      rows: rows(),
      ask: (repo) => repo.findByScopes([SCOPE, SCOPE2], { recipientId: BOB }),
      expect: [U2, U3],
      order: 'any',
      on: 'real',
    },
    {
      name: 'findByScopes: campaignId',
      rows: rows(),
      ask: (repo) =>
        repo.findByScopes([SCOPE, SCOPE2], { campaignId: CAMPAIGN_B }),
      expect: [U3],
      order: 'any',
      on: 'real',
    },
    {
      name: 'findByScopes: direction + recipientId + campaignId',
      rows: rows(),
      ask: (repo) =>
        repo.findByScopes([SCOPE, SCOPE2], {
          direction: 'student_student',
          recipientId: BOB,
          campaignId: CAMPAIGN_A,
        }),
      expect: [U2],
      order: 'any',
      on: 'real',
    },
    {
      name: 'findByScopes: фильтр не расширяет выборку за скоупы',
      rows: rows(),
      ask: (repo) => repo.findByScopes([SCOPE], { recipientId: BOB }),
      expect: [U3],
      order: 'any',
      on: 'real',
    },
    {
      name: 'findByRecipient',
      rows: rows(),
      ask: (repo) => repo.findByRecipient(BOB),
      expect: [U2, U3],
      order: 'any',
      on: 'real',
    },
    {
      name: 'findByRecipient: direction',
      rows: rows(),
      ask: (repo) => repo.findByRecipient(BOB, { direction: 'student_mentor' }),
      expect: [],
      on: 'real',
    },
    {
      name: 'findByRecipient: campaignId',
      rows: rows(),
      ask: (repo) => repo.findByRecipient(BOB, { campaignId: CAMPAIGN_B }),
      expect: [U3],
      order: 'any',
      on: 'real',
    },
    {
      name: 'findByRecipient: другой адресат в фильтре',
      rows: rows(),
      ask: (repo) => repo.findByRecipient(BOB, { recipientId: MENTOR }),
      expect: [],
      on: 'real',
    },
    {
      name: 'findByRecipient: тот же адресат в фильтре',
      rows: rows(),
      ask: (repo) => repo.findByRecipient(BOB, { recipientId: BOB }),
      expect: [U2, U3],
      order: 'any',
      on: 'real',
    },
  ],
}).describe();

// Своё поведение `ReviewJsonRepo`: пару (кампания, автор, адресат) проверяет
// `write`, набор знает только занятый uuid (С-2).
describe('ReviewJsonRepo — пара (кампания, автор, адресат) на записи', () => {
  const dir = useTempDir('review-pair-');
  const path = () => dir().file('reviews.json');

  test('дубль пары с другим uuid — VersionConflict, файл не изменён', async () => {
    const repo = new ReviewJsonRepo(path());
    const first = sample(U1);
    await repo.save(first);
    const before = await Bun.file(path()).text();

    const twin = expectOk(
      ReviewAr.create(
        {
          uuid: U2,
          campaignId: CAMPAIGN_A,
          scopeId: SCOPE,
          authorId: ALICE,
          direction: 'student_mentor',
          authorOutcome: 'completed_passed',
          recipientId: first.recipientId,
          text: TEXT,
        },
        T0,
      ),
    );
    await expect(repo.save(twin)).rejects.toBeInstanceOf(VersionConflict);

    expect(await Bun.file(path()).text()).toBe(before);
  });
});
