import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { UserStudyVo } from '../../user-study.types';
import { StudentArDef } from '../student.ar';

/**
 * Сводка «Учёба» человека: его участия в потоках (запись и поток) и итоги
 * (дни занятий, ритм по неделям школы). `userId` — выбор читателя, а не
 * субъект: профиль открывает любой пользователь (решение 5 spec трека
 * `my-profile`), поэтому `allowAll`. Неизвестный человек и человек без
 * участий отвечают одинаково — пустым ответом. Сборка — `UserStudyDqs`.
 */
export const GetUserStudyUcDef = UseCaseDef.define({
  name: 'getUserStudy',
  label: 'Учёба человека',
  description:
    'Участия человека в потоках — запись студента и поток; подробности читают getStudentProgress и getStream — и итоги: с какого времени учится, последнее занятие, дни занятий, ритм по неделям. Заявки и отклонённые не входят.',
  type: 'query',
  aggregate: StudentArDef,
  callers: ['user'],
  visible: true,
  policy: allowAll,
  input: v.object({
    userId: F.uuid('человека, чья учёба нужна'),
  }),
  output: UserStudyVo,
  errors: [],
});
