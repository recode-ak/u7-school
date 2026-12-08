import { describe, expect, it } from 'bun:test';
import { normalize } from 'dmg-core/graph';
import { PeerReviewModuleDef } from './peer-review.module';

describe('PeerReviewModuleDef — состав', () => {
  it('8 UC, 2 ER (создание и закрытие окна «ушёл»), dependsOn user и stream', () => {
    const n = normalize(PeerReviewModuleDef);
    expect(n).toMatchObject({
      dependsOn: ['user', 'stream'],
      reactions: ['createStudentCampaign', 'closeLeftCampaign'],
      jobs: [],
    });
    expect([...n.useCases].sort()).toEqual(
      [
        'getMyCampaigns',
        'getCampaignRecipients',
        'getReviewOccasions',
        'createReview',
        'getMyReview',
        'listMyReviews',
        'listScopeReviews',
        'listScopeFacts',
      ].sort(),
    );
  });
});
