import { UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StudentArDef } from '../student.ar';
import { StudentPolicy } from '../student.policy';
import { StudySessionsReportVo } from '../student.types';

/**
 * Разовая миграция (Р-7): восстанавливает занятия записям без занятий по
 * отметкам шагов. Схему записи агрегат проверяет сам — при `restore` и после
 * каждой мутации. После выкатки Def, UC, `reconstructSessions` и `findAll`
 * удаляются.
 */
export const ReconstructStudySessionsUcDef = UseCaseDef.define({
  name: 'reconstructStudySessions',
  label: 'Восстановить занятия студентов',
  description:
    'Восстанавливает занятия записям студентов без занятий по отметкам «Выполнено»; записи с занятиями пропускает.',
  type: 'command',
  aggregate: StudentArDef,
  callers: ['user'],
  policy: StudentPolicy.rules.canReconstructSessions,
  visible: false,
  input: v.object({}),
  output: StudySessionsReportVo,
  errors: [],
  emits: [],
});
