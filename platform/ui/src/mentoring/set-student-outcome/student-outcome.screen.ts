import {
  CompleteStudentUcDef,
  GetStreamUcDef,
  GetStudentProgressUcDef,
  MarkAbandonedUcDef,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { StudentCardScreenDef } from '../../streams/view-stream-students/student-card.screen';

/** Поток примеров: поток хаба. */
const STREAM = '00000000-0000-4000-8000-0000000b0001';

/** Запись студента примеров: её id — адрес экрана. */
const RECORD = '00000000-0000-4000-8000-0000000e0001';

/** Название потока и имя студента в примерах. */
const TITLE = 'Fullstack JavaScript — осень';
const NAME = 'Алия Сеитова';

/** Сообщение студенту, о котором предупреждает подтверждение итога. */
const OUTCOME_NOTICE = 'Студент получит сообщение об итоге.';

/** Положение записи студента, от которого зависит, что можно нажать. */
const STATES = ['enrolled', 'studying', 'completed', 'left'] as const;

/** Итог по модулю, как его называет домен. */
const OUTCOMES = ['advanced', 'not_advanced', 'unfinished'] as const;

/**
 * «Итог»: ментор ставит студенту итог по модулю, меняет его или снимает
 * студента с учёбы. Права — `canManage` потока из адреса, положение записи —
 * из признаков записи (`GetStudentProgressUcDef`): экран их не пересчитывает
 * (D-72). Запись должна принадлежать потоку адреса, иначе — «студент не
 * найден». Адрес — поток и запись: значения адреса попадают в `data/links`;
 * человек в адресе — вход возврата «по человеку» карточки студента (D-DEBT-28).
 */
export const StudentOutcomeScreenDef = ScreenDef.define({
  name: 'studentOutcome',
  label: '🎯 Итог',
  description:
    'Итог студента по модулю: три итога по словарю («Пройден», «Пройден, но не освоен», «Не пройден») и «Снять с учёбы». Каждый итог и снятие — с подтверждением: студент получит сообщение. Заголовок «Итог» или «Сменить итог» (итог уже есть, он показан строкой «Сейчас»). Без права управлять потоком действий нет; зачисленному, не начавшему, итоги отключены с причиной домена; у закрытой записи скрыты все четыре действия, после итога скрыто «Снять с учёбы». Запись должна быть из потока адреса.',
  hint: 'Поставь итог по модулю или сними студента с учёбы',
  params: v.strictObject({
    streamId: F.uuid('потока записи'),
    studentId: F.uuid('записи студента'),
    nextStudentId: v.optional(
      F.uuid('записи следующего студента карточки; после итога открывается он'),
    ),
    userId: v.optional(
      F.uuid(
        'человека — пришли из карточки «по человеку»: возврат в неё; нет — в карточку «по потоку»',
      ),
    ),
  }),
  reads: [GetStreamUcDef, GetStudentProgressUcDef, GetUsersByIdsUcDef],
  data: v.object({
    streamTitle: v.pipe(v.string(), v.description('Название потока')),
    studentName: v.optional(
      v.pipe(
        v.string(),
        v.description('Имя студента; нет — профиль не найден'),
      ),
    ),
    state: v.pipe(
      v.picklist(STATES),
      v.description(
        'Положение записи: зачислен и не начал, учится, итог поставлен, ушёл',
      ),
    ),
    current: v.optional(
      v.pipe(
        v.picklist(OUTCOMES),
        v.description('Поставленный итог; есть, когда запись завершена'),
      ),
    ),
    canManage: v.pipe(
      v.boolean(),
      v.description(
        'Человек управляет потоком: ментор потока или администратор',
      ),
    ),
  }),
  actions: {
    advanced: {
      label: '✅ Пройден',
      description:
        'Итог «пройден»; нужны права на поток и учащийся или завершённый студент. Студент получает сообщение; после — карточка студента входа, откуда пришли.',
      hint: 'Студент прошёл модуль',
      uc: CompleteStudentUcDef,
      to: (): readonly AnyScreenDef[] => [StudentCardScreenDef],
      confirm: {
        label: 'Поставить итог «Пройден»?',
        description: OUTCOME_NOTICE,
      },
    },
    notAdvanced: {
      label: '🟡 Пройден, но не освоен',
      description:
        'Итог «пройден, но не освоен»; те же условия, что у «Пройден». Студент получает сообщение; после — карточка студента входа, откуда пришли.',
      hint: 'Студент прошёл модуль, но не освоил его',
      uc: CompleteStudentUcDef,
      to: (): readonly AnyScreenDef[] => [StudentCardScreenDef],
      confirm: {
        label: 'Поставить итог «Пройден, но не освоен»?',
        description: OUTCOME_NOTICE,
      },
    },
    unfinished: {
      label: '❌ Не пройден',
      description:
        'Итог «не пройден»; те же условия, что у «Пройден». Студент получает сообщение; после — карточка студента входа, откуда пришли.',
      hint: 'Студент не прошёл модуль',
      uc: CompleteStudentUcDef,
      to: (): readonly AnyScreenDef[] => [StudentCardScreenDef],
      confirm: {
        label: 'Поставить итог «Не пройден»?',
        description: OUTCOME_NOTICE,
      },
    },
    abandon: {
      label: '⛔ Снять с учёбы',
      description:
        'Снимает студента с учёбы по решению ментора: причина `by_mentor`, студент получает сообщение; доступно зачисленному и учащемуся, после итога и у ушедшего скрыто; после — карточка студента входа, откуда пришли.',
      hint: 'Снять студента с учёбы',
      uc: MarkAbandonedUcDef,
      to: (): readonly AnyScreenDef[] => [StudentCardScreenDef],
      confirm: {
        label: 'Снять студента с учёбы?',
        description:
          'Студент будет исключён из группы студентов и получит сообщение.',
      },
    },
    toStudent: {
      label: '⬅️ К студенту',
      description:
        'Возврат к карточке студента того входа, откуда пришли: «по потоку» или «по человеку».',
      hint: 'Вернуться к студенту',
      to: (): readonly AnyScreenDef[] => [StudentCardScreenDef],
    },
  },
  catches: [
    StudentErrors.NOT_COMPLETABLE,
    StudentErrors.NOT_STUDYING,
    StudentErrors.NOT_FOUND,
  ],
  examples: {
    studying: {
      label: 'Студент учится',
      description: 'Ментор потока: итога нет, все четыре действия доступны.',
      params: { streamId: STREAM, studentId: RECORD },
      data: {
        streamTitle: TITLE,
        studentName: NAME,
        state: 'studying',
        canManage: true,
      },
    },
    completed: {
      label: 'Итог уже есть',
      description:
        'Итог поставлен: заголовок «Сменить итог», «Сейчас: Пройден»; снятие скрыто.',
      params: { streamId: STREAM, studentId: RECORD },
      data: {
        streamTitle: TITLE,
        studentName: NAME,
        state: 'completed',
        current: 'advanced',
        canManage: true,
      },
    },
    enrolled: {
      label: 'Студент ещё не начал',
      description:
        'Зачислен, шагов нет: итоги отключены с причиной, снятие доступно.',
      params: { streamId: STREAM, studentId: RECORD },
      data: {
        streamTitle: TITLE,
        studentName: NAME,
        state: 'enrolled',
        canManage: true,
      },
    },
    left: {
      label: 'Студент ушёл',
      description:
        'Запись закрыта: все четыре действия скрыты, остаётся «К студенту».',
      params: { streamId: STREAM, studentId: RECORD },
      data: {
        streamTitle: TITLE,
        studentName: NAME,
        state: 'left',
        canManage: true,
      },
    },
    noName: {
      label: 'Без имени',
      description: 'Профиль студента не найден: вместо имени — «Студент».',
      params: { streamId: STREAM, studentId: RECORD },
      data: { streamTitle: TITLE, state: 'studying', canManage: true },
    },
    viewer: {
      label: 'Без прав',
      description:
        'Человек потоком не управляет: четыре действия скрыты, остаётся «К студенту».',
      params: { streamId: STREAM, studentId: RECORD },
      data: {
        streamTitle: TITLE,
        studentName: NAME,
        state: 'studying',
        canManage: false,
      },
    },
  },
});
