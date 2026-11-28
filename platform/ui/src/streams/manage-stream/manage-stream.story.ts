import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ViewStreamStoryDef } from '../view-stream/view-stream.story';
import { RemoveCandidateScreenDef } from './remove-candidate.screen';

/**
 * Разбор бездействующего студента: ментор открывает кандидата на снятие по
 * ссылке уведомления, смотрит свежие дни и снимает студента с учёбы или
 * возвращается к карточке потока. Вход — ссылка уведомления `candidateNotice`;
 * «Снять» и «К потоку» ведут на карточку, поэтому связь `leads` на сторис
 * потока.
 */
export const ManageStreamStoryDef = StoryDef.define({
  name: 'manageStream',
  label: 'Управление потоком',
  description:
    'Ментор разбирается с бездействующим студентом: видит свежие дни без активности, имя и название потока, снимает студента с учёбы с подтверждением или возвращается к карточке.',
  hint: 'Реши, снимать ли студента, который давно не занимается',
  callers: ['user'],
  goal: 'чтобы бездействующий студент не тянул поток дальше',
  start: RemoveCandidateScreenDef,
  screens: [
    RemoveCandidateScreenDef,
    // gen:screens
  ],
  outcomes: {},
  leads: (): readonly AnyStoryDef[] => [ViewStreamStoryDef],
});
