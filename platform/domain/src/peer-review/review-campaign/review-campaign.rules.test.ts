import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import { ReviewCampaignAr } from './review-campaign.ar';
import { ReviewCampaignRules } from './review-campaign.rules';

const SCOPE = '22222222-2222-4222-8222-222222222222';
const OTHER_SCOPE = '22222222-2222-4222-8222-222222222223';
const SUBJECT = '77777777-7777-4777-8777-777777777777';
const OTHER_SUBJECT = '77777777-7777-4777-8777-777777777778';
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

describe('ReviewCampaignRules.unique (D-40, DOM-16): ключ (скоуп, субъект, вид судьбы)', () => {
  it('кампаний на пару нет — ok', () => {
    expectOk(unique.check(ctx('left', [])));
    expectOk(unique.check(ctx('completed', [])));
  });

  it('есть кампания того же вида — ALREADY_EXISTS (conflict)', () => {
    const error = expectErr(
      unique.check(ctx('left', [campaign()])),
      'REVIEW_CAMPAIGN_ALREADY_EXISTS',
    );
    expect(error.kind).toBe('conflict');
  });

  it('есть «ушёл» — «завершил» той же пары разрешён (вернувшийся)', () => {
    expectOk(unique.check(ctx('completed', [campaign()])));
  });

  it('есть «завершил» — «ушёл» той же пары разрешён', () => {
    expectOk(
      unique.check(ctx('left', [campaign(SCOPE, SUBJECT, 'completed_passed')])),
    );
  });

  it('вид один, исход разный: never_started при dropped — ALREADY_EXISTS', () => {
    expectErr(
      unique.check(ctx('left', [campaign(SCOPE, SUBJECT, 'never_started')])),
      'REVIEW_CAMPAIGN_ALREADY_EXISTS',
    );
    expectErr(
      unique.check(
        ctx('completed', [campaign(SCOPE, SUBJECT, 'completed_not_passed')]),
      ),
      'REVIEW_CAMPAIGN_ALREADY_EXISTS',
    );
  });

  it('другой скоуп или другой субъект того же вида — не мешает', () => {
    expectOk(
      unique.check(
        ctx('left', [campaign(OTHER_SCOPE), campaign(SCOPE, OTHER_SUBJECT)]),
      ),
    );
  });
});
