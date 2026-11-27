import {
  AnswerInviteStoryDef,
  ExploreSchoolStoryDef,
  OpenSchoolUiSetDef,
  SchoolHubScreenDef,
  WishConfirmedNotificationDef,
  WishCourseStoryDef,
  WishInvitedNotificationDef,
  WishModuleStoryDef,
} from '@u7-scl/ui';
import { UiAppDef } from 'dmg-ui';
import { DIALOG_CHANNEL } from 'dmg-ui/chat-ui';

/** Приложение UI платформы в Telegram-боте: беседа мессенджера, вход — хаб школы. */
export const OpenSchoolBotUiAppDef = UiAppDef.define({
  name: 'openSchoolBot',
  label: 'Бот платформы',
  description: 'Приложение UI платформы в беседе Telegram-бота.',
  set: OpenSchoolUiSetDef,
  channel: DIALOG_CHANNEL,
  stories: [
    ExploreSchoolStoryDef,
    AnswerInviteStoryDef,
    WishCourseStoryDef,
    WishModuleStoryDef,
  ],
  notifications: [WishInvitedNotificationDef, WishConfirmedNotificationDef],
  entries: {
    start: {
      label: 'Школа',
      description: 'Визитная карточка школы с начала.',
      address: SchoolHubScreenDef.at({}),
    },
  },
});
