import {
  AnswerInviteStoryDef,
  BrowseCoursesStoryDef,
  BrowseStreamsStoryDef,
  CandidateNoticeNotificationDef,
  CourseCardScreenDef,
  EnrollInStreamStoryDef,
  ExploreSchoolStoryDef,
  ManageStreamStoryDef,
  MentorInvitedNotificationDef,
  OpenSchoolUiSetDef,
  ReadScopeReviewsStoryDef,
  ReviewReceivedNotificationDef,
  SchoolHubScreenDef,
  StudentLeftNotificationDef,
  StudentRemovedNotificationDef,
  StudyStalledNotificationDef,
  SubjectInvitedNotificationDef,
  ViewStreamStoryDef,
  WishConfirmedNotificationDef,
  WishCourseStoryDef,
  WishInvitedNotificationDef,
  WishModuleStoryDef,
  WriteReviewsStoryDef,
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
    BrowseStreamsStoryDef,
    WishCourseStoryDef,
    WishModuleStoryDef,
    EnrollInStreamStoryDef,
    ViewStreamStoryDef,
    ManageStreamStoryDef,
    WriteReviewsStoryDef,
    ReadScopeReviewsStoryDef,
  ],
  notifications: [
    WishInvitedNotificationDef,
    WishConfirmedNotificationDef,
    SubjectInvitedNotificationDef,
    MentorInvitedNotificationDef,
    ReviewReceivedNotificationDef,
    StudyStalledNotificationDef,
    CandidateNoticeNotificationDef,
    StudentRemovedNotificationDef,
    StudentLeftNotificationDef,
  ],
  entries: {
    start: {
      label: 'Школа',
      description: 'Визитная карточка школы с начала.',
      address: SchoolHubScreenDef.at({}),
    },
    courses: {
      label: 'Курсы',
      description:
        'Каталог курсов с начала — ссылка `t.me/<бот>?start=courses`.',
      address: CourseCardScreenDef.at({}),
    },
  },
});
