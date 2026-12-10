import type { MyCampaignCard } from '@u7-scl/domain/peer-review/contract';

/**
 * Живая кампания отзывов, как её отдаёт `getMyCampaigns`: роль и число
 * адресатов. `subjectId` и `scopeId` по умолчанию постоянные; тест, зависящий
 * от идентификаторов своего мира, передаёт их в `extra`.
 */
export const campaignOf = (
  myRole: MyCampaignCard['myRole'],
  total: number,
  n = 1,
  extra: Partial<MyCampaignCard> = {},
): MyCampaignCard => ({
  campaignId: `00000000-0000-4000-8000-0000000c${String(n).padStart(4, '0')}`,
  context: 'stream_fate',
  scopeId: '00000000-0000-4000-8000-0000000b0001',
  subjectId: '00000000-0000-4000-8000-0000000a0001',
  myRole,
  expiresAt: Date.UTC(2026, 11, 20, 8),
  subjectOutcome: 'completed_passed',
  daysLeft: 7,
  progress: { done: 0, total },
  ...extra,
});
