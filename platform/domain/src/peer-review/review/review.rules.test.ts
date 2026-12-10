import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import { ReviewCampaignAr } from '../review-campaign/review-campaign.ar';
import { ReviewRules } from './review.rules';

// Перенос проверок моста `create-review-uc` (окно, адресат).

const CAMPAIGN = '11111111-1111-4111-8111-111111111111';
const SUBJECT = '77777777-7777-4777-8777-777777777777';
const MENTOR = '55555555-5555-4555-8555-555555555555';
const ALICE = '33333333-3333-4333-8333-333333333333';
const T0 = Date.UTC(2026, 8, 20, 10);
const T7 = Date.UTC(2026, 8, 27, 10);

const campaign = ReviewCampaignAr.restore({
  uuid: CAMPAIGN,
  context: 'stream_fate',
  scopeId: '22222222-2222-4222-8222-222222222222',
  subjectId: SUBJECT,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
  expiresAt: T7,
  participants: [ALICE],
  payload: { subjectOutcome: 'completed_passed', mentorId: MENTOR },
});

const { windowOpen, recipientAllowed } = ReviewRules.rules;

describe('ReviewRules.windowOpen', () => {
  it('до границы — ok, за 1 мс — ok', () => {
    expectOk(windowOpen.check({ campaign, at: T0 }));
    expectOk(windowOpen.check({ campaign, at: T7 - 1 }));
  });

  it('в момент expiresAt — закрыто (граница включительно), payload с числом', () => {
    const error = expectErr(
      windowOpen.check({ campaign, at: T7 }),
      'REVIEW_WINDOW_CLOSED',
    );
    expect(error.payload).toEqual({ campaignId: CAMPAIGN, expiresAt: T7 });

    const later = expectErr(
      windowOpen.check({ campaign, at: T7 + 60_000 }),
      'REVIEW_WINDOW_CLOSED',
    );
    expect(later.payload).toEqual({ campaignId: CAMPAIGN, expiresAt: T7 });
  });
});

describe('ReviewRules.recipientAllowed', () => {
  it('адресат из targetIdsFor автора (ментор → субъект) — ok', () => {
    expectOk(
      recipientAllowed.check({
        campaign,
        authorId: MENTOR,
        recipientId: SUBJECT,
      }),
    );
  });

  it('адресат не из targetIdsFor автора (ментор → соученик) — RECIPIENT_NOT_ALLOWED с payload', () => {
    const error = expectErr(
      recipientAllowed.check({
        campaign,
        authorId: MENTOR,
        recipientId: ALICE,
      }),
      'REVIEW_RECIPIENT_NOT_ALLOWED',
    );
    expect(error.payload).toEqual({
      campaignId: CAMPAIGN,
      authorId: MENTOR,
      recipientId: ALICE,
    });
  });
});
