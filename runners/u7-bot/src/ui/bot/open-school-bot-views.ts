import { AppChatViews } from 'dmg-ui/chat-ui';
import { OpenSchoolBotUiAppDef } from './open-school-bot.ui-app';
import { schoolChatViews } from './open-school-bot.views';

/** Сборка представлений приложения `openSchoolBot` в беседе: реестры его модулей (UI-06). */
export const openSchoolBotViews = AppChatViews.of(OpenSchoolBotUiAppDef, [
  schoolChatViews,
]);
