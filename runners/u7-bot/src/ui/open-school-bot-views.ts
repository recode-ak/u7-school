import { schoolChatViews } from '@u7-scl/fe-school-chat';
import { AppChatViews } from 'dmg-ui/chat-ui';
import { OpenSchoolBotUiAppDef } from './open-school-bot.ui-app';

/** Сборка представлений приложения `openSchoolBot` в беседе: реестры его модулей (UI-06). */
export const openSchoolBotViews = AppChatViews.of(OpenSchoolBotUiAppDef, [
  schoolChatViews,
]);
