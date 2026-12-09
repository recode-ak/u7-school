import { beforeEach, describe, expect, it, mock } from 'bun:test';
import { PeerReviewModuleDef, ReviewAr } from '@u7-scl/domain/peer-review';
import { type Identified, UserCaller } from 'dmg-core';
import { ModuleFacades } from 'dmg-core/app';
import { expectOk, TEST_TRACE, testAppContext } from 'dmg-core/testing';
import { ReviewCampaignRepoFake } from '../../review-campaign/review-campaign.repo.fake';
import { IDS, review } from '../review.fixture';
import type { ReviewRepo } from '../review.repo';
import { ReviewRepoFake } from '../review.repo.fake';
import { ListMyReviewsUc } from './list-my-reviews.uc';

// Адресат — субъект вызова (userId во входе нет).

const as = (uuid: string) => new UserCaller<Identified>({ uuid });
const ME = IDS.alice;
const U = (n: number) =>
  `aaaaaaaa-aaaa-4aaa-8aaa-${String(n).padStart(12, '0')}`;
const OTHER_CAMPAIGN = '3bbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

let reviews: ReviewRepoFake;
beforeEach(() => {
  reviews = new ReviewRepoFake();
});

function makeUc() {
  const { app } = testAppContext();
  return new ListMyReviewsUc(
    {
      app,
      facades: new ModuleFacades(),
      campaigns: new ReviewCampaignRepoFake(),
      reviews,
    },
    PeerReviewModuleDef,
  );
}

const list = (input: object = {}) => makeUc().handle(input, as(ME), TEST_TRACE);

/** Отзыв мне от автора. */
const toMe = (uuid: string, over: Parameters<typeof review>[0] = {}) =>
  review({
    uuid,
    authorId: IDS.bob,
    recipientId: ME,
    direction: 'student_student',
    ...over,
  });

describe('ListMyReviewsUc (S08)', () => {
  it('адресат — вызывающий; ответ — снимки отзывов', async () => {
    const findByRecipient = mock<ReviewRepo['findByRecipient']>(async () => [
      ReviewAr.restore(
        toMe(U(1), { text: 'Мне написал Боб, достаточно длинно.' }),
      ),
    ]);
    reviews.findByRecipient = findByRecipient;

    const res = expectOk(await list());

    expect(findByRecipient.mock.calls[0]?.[0]).toBe(ME);
    expect(res.reviews).toHaveLength(1);
    expect(res.reviews[0]).toMatchObject({
      reviewId: U(1),
      authorId: IDS.bob,
      text: 'Мне написал Боб, достаточно длинно.',
    });
  });
});

describe('ListMyReviewsUc — ReviewFilter', () => {
  const rows = () => [
    toMe(U(1), { direction: 'student_student' }),
    toMe(U(2), {
      direction: 'mentor_student',
      authorId: IDS.mentor,
      campaignId: OTHER_CAMPAIGN,
    }),
    toMe(U(3), { direction: 'student_student', campaignId: OTHER_CAMPAIGN }),
  ];

  it('UC передаёт фильтр репозиторию и сам в памяти не фильтрует', async () => {
    const ars = rows().map((r) => ReviewAr.restore(r));
    const findByRecipient = mock(async () => ars);
    reviews.findByRecipient = findByRecipient;
    const filter = { direction: 'mentor_student' as const };

    const res = expectOk(await list({ filter }));

    expect(findByRecipient).toHaveBeenCalledWith(ME, filter);
    expect(res.reviews).toHaveLength(3);
  });
});
