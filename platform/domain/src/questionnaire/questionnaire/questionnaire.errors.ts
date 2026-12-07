import { ErrorDef, F } from 'dmg-core';
import * as v from 'valibot';

/**
 * Ошибки агрегата анкеты (ERR-04). `NOT_INVITED` — один код для отказа
 * запуска и отказа от приглашения: текст общий для обеих операций.
 */
export const QuestionnaireErrors = ErrorDef.define('QUESTIONNAIRE', {
  NOT_FOUND: {
    kind: 'not_found',
    label: 'Анкета не найдена',
    description: 'Анкеты с таким идентификатором нет.',
    payload: v.object({ questionnaireId: F.uuid('анкеты') }),
  },
  NOT_INVITED: {
    kind: 'conflict',
    label: 'Анкета не в статусе invited, невозможно запустить или отказаться',
    description: 'Запустить или отклонить можно только приглашённую анкету.',
  },
  NOT_IN_PROGRESS: {
    kind: 'conflict',
    label: 'Анкета уже завершена',
    description: 'Отвечать можно только на анкету в работе.',
  },
  NOT_ACTIVE: {
    kind: 'conflict',
    label: 'Анкета не активна',
    description: 'Прервать можно только приглашённую или заполняемую анкету.',
  },
  INVALID_ANSWER: {
    kind: 'validation',
    label: 'Ответ не подходит к вопросу',
    description:
      'Код не из вариантов, пустой выбор, пустой текст или не тот вид ответа.',
  },
  QUESTION_NOT_CURRENT: {
    kind: 'conflict',
    label: 'Вопрос не текущий',
    description:
      'Отвечать можно только на текущий вопрос: ответ на закрытый или чужой не записывается.',
  },
  NO_PREVIOUS_QUESTION: {
    kind: 'conflict',
    label: 'Предыдущего вопроса нет',
    description: 'Текущий вопрос — первый на маршруте, вернуться некуда.',
  },
  CLARIFICATION_NOT_PENDING: {
    kind: 'conflict',
    label: 'Уточнение не ожидается',
    description: 'Пропустить можно только ожидаемое уточнение к ответу.',
  },
  NO_ANSWER_TO_KEEP: {
    kind: 'conflict',
    label: 'Нет ответа, который можно оставить',
    description:
      'У текущего вопроса нет прежнего ответа или ждётся уточнение к нему.',
  },
});
