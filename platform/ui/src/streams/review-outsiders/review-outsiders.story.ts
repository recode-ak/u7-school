import { StoryDef } from 'dmg-ui';
import { GroupOutsidersScreenDef } from './group-outsiders.screen';
// gen:imports

/**
 * Разбор участников без основания: организатор открывает список по ссылке
 * уведомления и исключает тех, кому в группе студентов не место. Один экран,
 * выходов и связей нет — возврат «Назад» беседы.
 */
export const ReviewOutsidersStoryDef = StoryDef.define({
  name: 'reviewOutsiders',
  label: 'Участники без основания',
  description:
    'Организатор школы видит вошедших в группу студентов без основания и исключает их из группы с подтверждением.',
  hint: 'Выведи из группы тех, у кого нет основания',
  callers: ['user'],
  goal: 'чтобы вывести из группы студентов тех, у кого нет основания',
  start: GroupOutsidersScreenDef,
  screens: [
    GroupOutsidersScreenDef,
    // gen:screens
  ],
  outcomes: {},
});
