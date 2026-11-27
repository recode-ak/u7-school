import { SubjectInvitedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { CampaignProfiles } from '../shared/campaign-profiles';

/** Приглашение субъекту окна: текст по виду кампании и исходу — в профиле. */
export const SubjectInvitedView = NotificationPresenter.for(
  SubjectInvitedNotificationDef,
  ({ context, title, outcome }) =>
    CampaignProfiles.of(context).subjectInvite(title, outcome),
);
