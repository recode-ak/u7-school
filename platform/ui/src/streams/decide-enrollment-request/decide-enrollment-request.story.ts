import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ViewStreamStudentsStoryDef } from '../view-stream-students/view-stream-students.story';
import { EnrollmentRequestScreenDef } from './enrollment-request.screen';
// gen:imports

/**
 * Решение по заявке в идущий поток: ментор открывает заявку со «Студентов
 * потока» или по ссылке уведомления, принимает её или отклоняет с причиной.
 * После решения — «Студенты потока»: связь `leads` на их сторис.
 */
export const DecideEnrollmentRequestStoryDef = StoryDef.define({
  name: 'decideEnrollmentRequest',
  label: 'Заявка в поток',
  description:
    'Ментор решает, пускать ли человека в идущий поток: принимает заявку с подтверждением или отклоняет её, указав причину, которую увидит заявитель.',
  hint: 'Реши, принять ли заявку в идущий поток',
  callers: ['user'],
  goal: 'чтобы решить, пускать ли человека в идущий поток',
  start: EnrollmentRequestScreenDef,
  screens: [
    EnrollmentRequestScreenDef,
    // gen:screens
  ],
  outcomes: {},
  leads: (): readonly AnyStoryDef[] => [ViewStreamStudentsStoryDef],
});
