import { DomainRuleDef, err, ok, type ReadonlyAr, RulesDef } from 'dmg-core';
import type { FateKind } from '../shared/campaign-fields';
import type { ReviewCampaignAr } from './review-campaign.ar';
import { ReviewCampaignErrors } from './review-campaign.errors';

/**
 * Контекст правила уникальности: ключ (скоуп, субъект, вид судьбы) из входа и
 * кампании, загруженные UC/ER (любой набор, например кампании пары).
 */
export type UniqueReviewCampaignCtx = {
  readonly scopeId: string;
  readonly subjectId: string;
  readonly fateKind: FateKind;
  readonly campaigns: readonly ReadonlyAr<ReviewCampaignAr>[];
};

/**
 * Одна кампания каждого вида судьбы на пару (скоуп, субъект) — доменное
 * правило без субъекта (D-40). Вид в ключе: вернувшийся и завершивший студент
 * получает окно «завершил», хотя окно «ушёл» уже было. Правило само отбирает
 * кампании ключа и не доверяет выборке вызывающего.
 */
const unique = DomainRuleDef.define({
  name: 'unique',
  label: 'Одна кампания каждого вида судьбы на студента потока',
  description:
    'Кампания окна судьбы создаётся, только если для пары (скоуп, субъект) кампании того же вида судьбы («ушёл» или «завершил») ещё нет.',
  error: ReviewCampaignErrors.ALREADY_EXISTS,
  check: ({
    scopeId,
    subjectId,
    fateKind,
    campaigns,
  }: UniqueReviewCampaignCtx) =>
    campaigns.some((campaign) => campaign.isFor(scopeId, subjectId, fateKind))
      ? err(ReviewCampaignErrors.ALREADY_EXISTS.make({ scopeId, subjectId }))
      : ok(),
});

export const ReviewCampaignRules = RulesDef.define({
  name: 'review-campaign',
  label: 'Правила кампаний отзывов',
  description:
    'Доменные правила без субъекта: уникальность кампании на пару и вид судьбы.',
  rules: { unique },
});
