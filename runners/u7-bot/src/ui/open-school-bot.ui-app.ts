import {
  AnswerInviteStoryDef,
  BrowseCoursesStoryDef,
  CourseCardScreenDef,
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

/** Приложение UI платформы в Telegram-боте: беседа мессенджера, входы — хаб школы и каталог курсов. */
export const OpenSchoolBotUiAppDef = UiAppDef.define({
  name: 'openSchoolBot',
  label: 'Бот платформы',
  description: 'Приложение UI платформы в беседе Telegram-бота.',
  set: OpenSchoolUiSetDef,
  channel: DIALOG_CHANNEL,
  stories: [
    ExploreSchoolStoryDef,
    AnswerInviteStoryDef,
    BrowseCoursesStoryDef,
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
    courses: {
      label: 'Курсы',
      description:
        'Каталог курсов с начала: ссылка и кнопка меню старого механизма.',
      address: CourseCardScreenDef.at({}),
    },
  },
});
