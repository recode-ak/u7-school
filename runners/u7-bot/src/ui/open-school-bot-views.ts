import { coursesChatViews } from '@u7-scl/fe-courses-chat';
import { homeChatViews } from '@u7-scl/fe-home-chat';
import { learningChatViews } from '@u7-scl/fe-learning-chat';
import { mentoringChatViews } from '@u7-scl/fe-mentoring-chat';
import { peerReviewChatViews } from '@u7-scl/fe-peer-review-chat';
import { profileChatViews } from '@u7-scl/fe-profile-chat';
import { questionnaireChatViews } from '@u7-scl/fe-questionnaire-chat';
import { schoolChatViews } from '@u7-scl/fe-school-chat';
import { streamsChatViews } from '@u7-scl/fe-streams-chat';
import { tasksChatViews } from '@u7-scl/fe-tasks-chat';
import { OpenSchoolUiSetDef } from '@u7-scl/ui';
import { AppChatViews } from 'dmg-ui/chat-ui';
import { OpenSchoolBotUiAppDef } from './open-school-bot.ui-app';

/** Сборки представлений UI платформы в беседе из реестров модулей (UI-06). */
export class OpenSchoolBotViews {
  private constructor() {}

  /** Приложение `openSchoolBot` — исполнитель беседы. */
  static of(): AppChatViews {
    return AppChatViews.of(OpenSchoolBotUiAppDef, [
      homeChatViews,
      schoolChatViews,
      coursesChatViews,
      peerReviewChatViews,
      streamsChatViews,
      learningChatViews,
      mentoringChatViews,
      questionnaireChatViews,
      profileChatViews,
      tasksChatViews,
    ]);
  }

  /** Набор целиком — превью и примеры CH-01. */
  static ofSet(): AppChatViews {
    return AppChatViews.ofSet(OpenSchoolUiSetDef, [
      homeChatViews,
      schoolChatViews,
      coursesChatViews,
      peerReviewChatViews,
      streamsChatViews,
      learningChatViews,
      mentoringChatViews,
      questionnaireChatViews,
      profileChatViews,
      tasksChatViews,
    ]);
  }
}
