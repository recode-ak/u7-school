import { TasksUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { MyTasksView } from './view-my-tasks/my-tasks.view';
// gen:imports

/** Представления модуля `tasks` в канале `chat`. */
export const tasksChatViews = ChatViews.of(TasksUiModuleDef, [
  MyTasksView,
  // gen:views
]);
