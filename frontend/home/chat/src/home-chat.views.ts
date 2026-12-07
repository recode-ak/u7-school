import { HomeUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { HomeMenuView } from './open-menu/home-menu.view';
// gen:imports

/** Представления модуля `home` в канале `chat`. */
export const homeChatViews = ChatViews.of(HomeUiModuleDef, [
  HomeMenuView,
  // gen:views
]);
