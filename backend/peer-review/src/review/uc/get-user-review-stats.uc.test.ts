import { beforeEach, describe, expect, it, mock } from 'bun:test';
import {
  PeerReviewModuleDef,
  ReviewAr,
  type ReviewState,
} from '@u7-scl/domain/peer-review';
import { type Identified, UserCaller } from 'dmg-core';
import { ModuleFacades } from 'dmg-core/app';
import { expectOk, TEST_TRACE, testAppContext } from 'dmg-core/testing';
import { ReviewCampaignRepoFake } from '../../review-campaign/review-campaign.repo.fake';
import { IDS, review } from '../review.fixture';
import type { ReviewRepo } from '../review.repo';
import { ReviewRepoFake } from '../review.repo.fake';
import { GetUserReviewStatsUc } from './get-user-review-stats.uc';

// Проводка: адресат берётся из входа, ответ — счётчики DQS.

const as = (uuid: string) => new UserCaller<Identified>({ uuid });
const OTHER_SCOPE = '3bbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

let reviews: ReviewRepoFake;
beforeEach(() => {
  reviews = new ReviewRepoFake();
});

function makeUc() {
  const { app } = testAppContext();
  return new GetUserReviewStatsUc(
    {
      app,
      facades: new ModuleFacades(),
      campaigns: new ReviewCampaignRepoFake(),
      reviews,
    },
    PeerReviewModuleDef,
  );
}

/** Фейк отвечает `rows`; вызывает UC от имени ментора для `userId`. */
const stats = (userId: string, rows: ReviewState[]) => {
  const findByRecipient = mock<ReviewRepo['findByRecipient']>(async () =>
    rows.map((r) => ReviewAr.restore(r)),
  );
  reviews.findByRecipient = findByRecipient;
  return {
    findByRecipient,
    run: () => makeUc().handle({ userId }, as(IDS.mentor), TEST_TRACE),
  };
};

describe('GetUserReviewStatsUc', () => {
  it('читает отзывы адресата из входа, а не вызывающего; отдаёт счётчики', async () => {
    const { findByRecipient, run } = stats(IDS.bob, [
      review({ recipientId: IDS.bob }),
      review({ recipientId: IDS.bob }),
      review({ recipientId: IDS.bob, scopeId: OTHER_SCOPE }),
    ]);

    expect(expectOk(await run())).toEqual({ received: 3, streams: 2 });
    expect(findByRecipient).toHaveBeenCalledTimes(1);
    expect(findByRecipient.mock.calls[0]?.[0]).toBe(IDS.bob);
  });

  it('нет отзывов — нули', async () => {
    const { run } = stats(IDS.bob, []);
    expect(expectOk(await run())).toEqual({ received: 0, streams: 0 });
  });
});
