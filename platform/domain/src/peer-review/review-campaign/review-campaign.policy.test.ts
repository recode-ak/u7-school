import { describe, expect, it } from 'bun:test';
import { allowed } from 'dmg-core';
import { ReviewCampaignAr } from './review-campaign.ar';
import {
  type ReviewCampaignCtx,
  ReviewCampaignPolicy,
} from './review-campaign.policy';

const SUBJECT = '77777777-7777-4777-8777-777777777777';
const MENTOR = '55555555-5555-4555-8555-555555555555';
const ALICE = '33333333-3333-4333-8333-333333333333';

const ctx: ReviewCampaignCtx = {
  campaign: ReviewCampaignAr.restore({
    uuid: '11111111-1111-4111-8111-111111111111',
    context: 'stream_fate',
    scopeId: '22222222-2222-4222-8222-222222222222',
    subjectId: SUBJECT,
    createdAt: 0,
    updatedAt: 0,
    version: 0,
    expiresAt: 1,
    participants: [ALICE],
    payload: { subjectOutcome: 'completed_passed', mentorId: MENTOR },
  }),
};
const user = (uuid: string) => ({ uuid });
const { isWindowAuthor } = ReviewCampaignPolicy.rules;

describe('ReviewCampaignPolicy.isWindowAuthor', () => {
  it('автор окна (ментор) — allowed', () => {
    expect(isWindowAuthor.evaluate(user(MENTOR), ctx)).toEqual(allowed);
  });

  it('субъект окна — allowed', () => {
    expect(isWindowAuthor.evaluate(user(SUBJECT), ctx)).toEqual(allowed);
  });

  it('адресуемый соученик, не автор окна — denied правилом isWindowAuthor', () => {
    expect(isWindowAuthor.evaluate(user(ALICE), ctx)).toMatchObject({
      allowed: false,
      rule: 'isWindowAuthor',
    });
  });
});
