import { UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StudentArDef } from '../student.ar';
import { StudentPolicy } from '../student.policy';
import { StudySessionsReportVo } from '../student.types';

/**
 * Предпросмотр миграции занятий: тот же расчёт, что у
 * `reconstructStudySessions`, ничего не пишет. Удаляется вместе с ним.
 */
export const PreviewStudySessionsReconstructionUcDef = UseCaseDef.define({
  name: 'previewStudySessionsReconstruction',
  label: 'Предпросмотр восстановления занятий',
  description:
    'Показывает, сколько записей студентов получат восстановленные занятия и сколько занятий появится; данные не меняет.',
  type: 'query',
  aggregate: StudentArDef,
  callers: ['user'],
  policy: StudentPolicy.rules.canReconstructSessions,
  visible: false,
  input: v.object({}),
  output: StudySessionsReportVo,
  errors: [],
});
