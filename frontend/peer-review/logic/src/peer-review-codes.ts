import {
  PeerReviewUiModuleDef,
  ReviewCampaignScreenDef,
  ReviewGuideScreenDef,
  ReviewHubScreenDef,
  ReviewInputScreenDef,
} from '@u7-scl/ui';
import { CodeLoader, CodeLoaders } from 'dmg-ui';
// gen:imports

/** Реестр кода модуля `peer-review`. */
export const peerReviewCodes = (): CodeLoaders =>
  CodeLoaders.of(PeerReviewUiModuleDef, [
    CodeLoader.screen(
      ReviewHubScreenDef,
      async () =>
        new (
          await import('./write-reviews/review-hub.scode')
        ).ReviewHubScreenCode(),
    ),
    CodeLoader.screen(
      ReviewCampaignScreenDef,
      async () =>
        new (
          await import('./write-reviews/review-campaign.scode')
        ).ReviewCampaignScreenCode(),
    ),
    CodeLoader.screen(
      ReviewInputScreenDef,
      async () =>
        new (
          await import('./write-reviews/review-input.scode')
        ).ReviewInputScreenCode(),
    ),
    CodeLoader.screen(
      ReviewGuideScreenDef,
      async () =>
        new (
          await import('./write-reviews/review-guide.scode')
        ).ReviewGuideScreenCode(),
    ),
    // gen:codes
  ]);
