import {
  ApproveEnrollmentRequestUcDef,
  DeclineEnrollmentRequestUcDef,
  GetStreamUcDef,
  ListEnrollmentRequestsUcDef,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  ENROLLMENT_REQUEST_EXAMPLE,
  EnrollmentRequestFields,
} from '../shared/enrollment-request-data';
import { LONG_STUDENT_NAME } from '../shared/inactivity-data';
import { StreamStudentsScreenDef } from '../view-stream-students/stream-students.screen';

const { streamId: STREAM, studentId: REQUEST } = ENROLLMENT_REQUEST_EXAMPLE;
const EXAMPLE = ENROLLMENT_REQUEST_EXAMPLE;

/**
 * Заявка в идущий поток: ментор решает, пускать ли человека. Заявка и момент
 * подачи — из `ListEnrollmentRequestsUcDef` (есть в списке — ждёт, нет —
 * решена или адрес чужой), имя — из `GetUsersByIdsUcDef`, название потока —
 * из `GetStreamUcDef`; право читать и решать проверяет домен, не-ментору
 * экран закрыт отказом чтения. Решённая заявка остаётся строкой итога,
 * действий нет; гонку двух решающих ловят `catches` — экран перечитывается.
 * Отказы правил одобрения (человек уже учится, поток завершён, шагов нет)
 * не перехвачены: человек видит текст правила. Параметры адреса недоверены.
 */
export const EnrollmentRequestScreenDef = ScreenDef.define({
  name: 'enrollmentRequest',
  label: '📨 Заявка в поток',
  description:
    'Заявка человека в идущий поток: название потока, имя, момент подачи и действия «Принять» с подтверждением и «Отклонить» с обязательной причиной; решённая заявка показывает итог.',
  hint: 'Реши, принять ли заявку в идущий поток',
  params: v.strictObject({
    streamId: F.uuid('потока'),
    studentId: F.uuid('записи-заявки'),
  }),
  reads: [GetStreamUcDef, ListEnrollmentRequestsUcDef, GetUsersByIdsUcDef],
  data: v.object(EnrollmentRequestFields),
  actions: {
    approve: {
      label: '✅ Принять',
      description:
        'Принимает заявку: человек начинает учиться в потоке с первого шага, ему уходит сообщение; после решения — «Студенты потока».',
      hint: 'Пустить человека в поток — он получит сообщение',
      uc: ApproveEnrollmentRequestUcDef,
      to: (): readonly AnyScreenDef[] => [StreamStudentsScreenDef],
      confirm: {
        label: 'Принять заявку?',
        description:
          'Студент получит сообщение и начнёт учиться в потоке с первого шага.',
      },
    },
    decline: {
      label: '❌ Отклонить',
      description:
        'Отклоняет заявку с причиной, которую увидит заявитель; он может подать заявку снова. Без отдельного подтверждения: подтверждением служит ввод причины. После решения — «Студенты потока».',
      hint: 'Отказать — укажи причину, студент получит сообщение',
      uc: DeclineEnrollmentRequestUcDef,
      fields: ['reason'],
      to: (): readonly AnyScreenDef[] => [StreamStudentsScreenDef],
    },
  },
  primary: 'approve',
  catches: [StudentErrors.NOT_FOUND, StudentErrors.REQUEST_NOT_PENDING],
  examples: {
    pending: {
      label: 'Ждёт решения',
      description: 'Заявка с именем: доступны «Принять» и «Отклонить».',
      params: { streamId: STREAM, studentId: REQUEST },
      data: {
        streamTitle: EXAMPLE.streamTitle,
        studentName: EXAMPLE.studentName,
        requestedAt: EXAMPLE.requestedAt,
        pending: true,
      },
    },
    noProfile: {
      label: 'Без профиля',
      description: 'Профиля подавшего нет — вид пишет «Студент».',
      params: { streamId: STREAM, studentId: REQUEST },
      data: {
        streamTitle: EXAMPLE.streamTitle,
        requestedAt: EXAMPLE.requestedAt,
        pending: true,
      },
    },
    decided: {
      label: 'Уже рассмотрена',
      description:
        'Заявку уже решили или адрес чужой: строка итога, действий нет.',
      params: { streamId: STREAM, studentId: REQUEST },
      data: {
        streamTitle: EXAMPLE.streamTitle,
        pending: false,
        decisionLabel: StudentErrors.REQUEST_NOT_PENDING.label,
      },
    },
    long: {
      label: 'Длинное имя',
      description:
        'Длинное имя подавшего — проверка лимитов сообщения мессенджера.',
      params: { streamId: STREAM, studentId: REQUEST },
      data: {
        streamTitle: EXAMPLE.streamTitle,
        studentName: LONG_STUDENT_NAME,
        requestedAt: EXAMPLE.requestedAt,
        pending: true,
      },
    },
  },
});
