import { UiModuleDef } from 'dmg-ui';
import { MyTasksScreenDef } from './view-my-tasks/my-tasks.screen';
import { ViewMyTasksStoryDef } from './view-my-tasks/view-my-tasks.story';
// gen:imports

/** UI-модуль «Мои задачи»: дела, которые ждут решения человека, по одному. */
export const TasksUiModuleDef = UiModuleDef.define({
  name: 'tasks',
  label: 'Мои задачи',
  description:
    'Дела, которые ждут моего решения: карточки по одной, давние первыми, с решением прямо на карточке.',
  screens: [
    MyTasksScreenDef,
    // gen:screens
  ],
  stories: [
    ViewMyTasksStoryDef,
    // gen:stories
  ],
  notifications: [
    // gen:notifications
  ],
});
