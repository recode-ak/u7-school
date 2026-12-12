import { MentorInvitedNotificationDef } from '@o-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { CampaignProfiles } from '../shared/campaign-profiles';

/** Приглашение ментору по судьбе подопечного; имени нет — запасное слово профиля. */
export const MentorInvitedView = NotificationPresenter.for(
  MentorInvitedNotificationDef,
  ({ context, title, outcome, name }) =>
    CampaignProfiles.of(context).mentorInvite(title, outcome, name),
);
