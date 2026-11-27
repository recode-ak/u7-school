import type { CampaignContext } from '@u7-scl/domain/peer-review/contract';
import type { CampaignProfile } from './campaign-profiles.types';
import { StreamFateProfile } from './stream-fate-profile';

/**
 * Реестр профилей по виду кампании. Запись исчерпывающая по `CampaignContext`:
 * новый вид кампании не соберётся, пока для него нет профиля.
 */
export class CampaignProfiles {
  private static readonly BY_CONTEXT: Readonly<
    Record<CampaignContext, CampaignProfile>
  > = { stream_fate: new StreamFateProfile() };

  private constructor() {}

  /** Профиль текстов вида кампании. */
  static of(context: CampaignContext): CampaignProfile {
    return CampaignProfiles.BY_CONTEXT[context];
  }
}
