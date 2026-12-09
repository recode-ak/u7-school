import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import { ReviewCampaignAr } from './review-campaign.ar';
import { ReviewCampaignRules } from './review-campaign.rules';

const SCOPE = '22222222-2222-4222-8222-222222222222';
const SUBJECT = '77777777-7777-4777-8777-777777777777';
const MENTOR = '55555555-5555-4555-8555-555555555555';

const campaign = (
  scopeId = SCOPE,
  subjectId = SUBJECT,
  subjectOutcome:
    | 'completed_passed'
    | 'completed_not_passed'
    | 'dropped'
    | 'never_started' = 'dropped',
) =>
  ReviewCampaignAr.restore({
    uuid: crypto.randomUUID(),
    context: 'stream_fate',
    scopeId,
    subjectId,
    createdAt: 0,
    updatedAt: 0,
    version: 0,
    expiresAt: 7 * 24 * 3600 * 1000,
    participants: [],
    payload: { subjectOutcome, mentorId: MENTOR },
  });

const { unique } = ReviewCampaignRules.rules;

/** Контекст правила: ключ (скоуп, субъект, вид судьбы) и кампании. */
const ctx = (
  fateKind: 'completed' | 'left',
  campaigns: ReturnType<typeof campaign>[],
  scopeId = SCOPE,
  subjectId = SUBJECT,
) => ({ scopeId, subjectId, fateKind, campaigns });

describe('ReviewCampaignRules.unique (D-40): ключ (скоуп, субъект, вид судьбы)', () => {
  it('есть кампания того же вида — ALREADY_EXISTS с парой (скоуп, субъект)', () => {
    const error = expectErr(
      unique.check(ctx('left', [campaign()])),
      'REVIEW_CAMPAIGN_ALREADY_EXISTS',
    );
    expect(error.payload).toEqual({ scopeId: SCOPE, subjectId: SUBJECT });
  });

  it('кампаний нет — ok', () => {
    expectOk(unique.check(ctx('left', [])));
  });

  it('есть «ушёл» — «завершил» той же пары разрешён (вернувшийся)', () => {
    expectOk(unique.check(ctx('completed', [campaign()])));
  });
});
