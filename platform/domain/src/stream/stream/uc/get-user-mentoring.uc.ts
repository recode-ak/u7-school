import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { UserMentoringVo } from '../../user-mentoring.types';
import { StreamArDef } from '../stream.ar';

/**
 * Сводка «Менторство» человека: потоки, где он ментор, с числом участников и
 * исходами, и итоги. `userId` — выбор читателя, а не субъект: профиль
 * открывает любой пользователь (решение 5 spec трека `my-profile`), поэтому
 * `allowAll`. Идентичности студентов не отдаются — только числа. Сборка —
 * `UserMentoringDqs`.
 */
export const GetUserMentoringUcDef = UseCaseDef.define({
  name: 'getUserMentoring',
  label: 'Менторство человека',
  description:
    'Потоки, где человек — ментор: статус, даты, число участников и их исходы как есть; итоги — различных людей и исходы по всем потокам. Разбивка исходов — как у getStreamProgress. Заявки и отклонённые не считаются.',
  type: 'query',
  aggregate: StreamArDef,
  callers: ['user'],
  visible: true,
  policy: allowAll,
  input: v.object({
    userId: F.uuid('человека, чьё менторство нужно'),
  }),
  output: UserMentoringVo,
  errors: [],
});
