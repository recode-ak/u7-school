import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ViewProfileStoryDef } from '../../profile/view-profile/view-profile.story';
import { FillQuestionnaireStoryDef } from '../../questionnaire/fill-questionnaire/fill-questionnaire.story';
import { MyTasksScreenDef } from './my-tasks.screen';
// gen:imports

/**
 * Сторис «Мои задачи»: один экран — дела, которые ждут человека, по одному.
 * С карточки человек уходит в профиль подавшего или в начатую анкету — связи
 * `leads`; исход — главное меню.
 */
export const ViewMyTasksStoryDef = StoryDef.define({
  name: 'viewMyTasks',
  label: 'Мои задачи',
  description:
    'Человек разбирает дела, которые ждут его: смотрит карточку дела и делает его — решает прямо на карточке или переходит туда, где его заканчивают (начатая анкета).',
  hint: 'Дела, которые ждут тебя',
  callers: ['user'],
  goal: 'чтобы не упустить дела, которые ждут меня',
  start: MyTasksScreenDef,
  screens: [
    MyTasksScreenDef,
    // gen:screens
  ],
  outcomes: {
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек открывает главное меню.',
      exits: [MyTasksScreenDef.exits.mainMenu],
      after: 'home',
    },
  },
  leads: (): readonly AnyStoryDef[] => [
    ViewProfileStoryDef,
    FillQuestionnaireStoryDef,
  ],
});
