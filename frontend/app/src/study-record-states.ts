import type {
  StudentStatus,
  StudentView,
} from '@u7-scl/domain/stream/contract';
import type { StudyRecordStateName } from '@u7-scl/ui';

/**
 * Состояние закрытой записи по статусу домена: живые записи (`enrolled`,
 * `active`) сюда не доходят — у них состояние зависит от старта потока и
 * признака «ждёт итога». Заявка и отклонённая — мост до экранов заявки:
 * своих состояний у них пока нет, ближайшие — «ждёт» и «ушёл».
 */
const CLOSED_STATES: Readonly<Record<StudentStatus, StudyRecordStateName>> = {
  enrolled: 'waiting',
  active: 'studying',
  advanced: 'advanced',
  not_advanced: 'notAdvanced',
  unfinished: 'unfinished',
  abandoned: 'left',
  requested: 'waiting',
  declined: 'left',
};

/**
 * Состояние записи студента: одно на хаб учёбы и общий экран прогресса, чтобы
 * «ждёт итога» читалось в одном месте. «Программа пройдена» — признак домена
 * `awaitsOutcome` из ответа `getStudentProgress`; экран шаги не считает.
 */
export class StudyRecordStates {
  private constructor() {}

  /**
   * Состояние записи: у живой его даёт старт потока и признак домена, у
   * закрытой — статус. Признак не прочитан — `false`: запись учится.
   */
  static of(
    student: Pick<StudentView, 'inProgress' | 'enrolled' | 'status'>,
    awaitsOutcome: boolean,
  ): StudyRecordStateName {
    if (!student.inProgress) return CLOSED_STATES[student.status];
    // Зачислен, поток не запущен: ни шага, ни занятия — ждёт старта.
    if (student.enrolled) return 'waiting';
    return awaitsOutcome ? 'programDone' : 'studying';
  }
}
