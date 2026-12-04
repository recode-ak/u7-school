import { ErrorDef, F } from 'dmg-core';
import * as v from 'valibot';

/**
 * Ошибки агрегата `student`. `label` — текст, который видит пользователь
 * (прежние тексты legacy-исключений); статус студента в него не входит —
 * `label` статичен.
 */
export const StudentErrors = ErrorDef.define('STUDENT', {
  NOT_FOUND: {
    kind: 'not_found',
    label: 'Студент не найден',
    description: 'Записи студента с таким идентификатором нет.',
  },
  ENROLLMENT_CLOSED: {
    kind: 'conflict',
    label: 'Набор на поток закрыт.',
    description: 'Зачислить можно только в поток, который находится в наборе.',
  },
  TOO_MANY_ATTEMPTS: {
    kind: 'conflict',
    label: 'Слишком много неверных слов',
    description:
      'Три неверных кодовых слова подряд закрывают запись на окно блокировки.',
    payload: v.object({
      lockedUntil: F.timestamp('окончания блокировки записи'),
    }),
  },
  ALREADY_STUDYING: {
    kind: 'conflict',
    label: 'Вы уже проходите обучение в другом потоке',
    description: 'У пользователя уже есть живая запись студента.',
  },
  MENTOR_CANNOT_ENROLL: {
    kind: 'conflict',
    label: 'Вы ведёте этот поток — записаться в него студентом нельзя',
    description:
      'Ментор потока не записывается в него студентом: кампания отзывов получила бы субъекта, совпадающего с ментором.',
  },
  PREREQUISITE_NOT_PASSED: {
    kind: 'conflict',
    label: 'Сначала пройдите предыдущий модуль',
    description: 'Предыдущий модуль курса не пройден.',
    payload: v.object({
      moduleTitle: v.pipe(
        v.string(),
        v.description('Название модуля, который нужно пройти'),
      ),
    }),
  },
  NO_STEPS: {
    kind: 'conflict',
    label: 'В потоке нет доступных шагов',
    description: 'В снимке контента потока нет ни одного шага.',
  },
  STEP_NOT_IN_STREAM: {
    kind: 'validation',
    label: 'Шаг не найден в структуре потока',
    description: 'Шага нет в снимке контента потока.',
  },
  STEP_NOT_ISSUED: {
    kind: 'conflict',
    label: 'Нельзя завершить шаг: он не был выдан студенту.',
    description: 'Завершить можно только выданный студенту шаг.',
  },
  STEP_NOT_CURRENT: {
    kind: 'conflict',
    label: 'Отметить можно только текущий шаг.',
    description:
      'Выполненным отмечается только шаг, на котором студент сейчас; выданный раньше и не завершённый — нет.',
  },
  STUDY_CLOSED: {
    kind: 'conflict',
    label: 'Учёба в этом потоке уже закончена — шаг отметить нельзя.',
    description:
      'Шаги отмечает только учащийся или зачисленный: после исхода или ухода запись закрыта.',
  },
  STEP_ALREADY_ISSUED: {
    kind: 'conflict',
    label: 'Шаг уже выдан этому студенту.',
    description: 'Один и тот же шаг студенту выдаётся один раз.',
  },
  NOT_ENROLLED: {
    kind: 'conflict',
    label: 'Нельзя активировать студента: он уже не только зачислен.',
    description: 'Активировать можно только зачисленного студента.',
  },
  NOT_STUDYING: {
    kind: 'conflict',
    label: 'Нельзя снять студента с учёбы: он уже не учится.',
    description: 'Снять с учёбы можно только зачисленного или учащегося.',
  },
  NOT_COMPLETABLE: {
    kind: 'conflict',
    label: 'Нельзя завершить студента: он не учится.',
    description: 'Исход можно указать только учащемуся или уже завершившему.',
  },
  NOT_COMPLETED: {
    kind: 'conflict',
    label: 'Выбор «что дальше» — только после завершения потока',
    description:
      'Запись ещё не завершена: о следующем шаге обучения решает выпускник потока.',
  },
  NEXT_NOT_ALLOWED: {
    kind: 'conflict',
    label: '«Дальше» доступно только при итоге «Пройден».',
    description:
      'Итог «пройден, но не освоен» или «не пройден»: «дальше» недоступно, остаются «повторить» и «не решил».',
  },
});
