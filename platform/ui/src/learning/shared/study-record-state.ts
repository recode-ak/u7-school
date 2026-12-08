import * as v from 'valibot';

/** Состояние записи студента в хабе и на экране прогресса: живые записи, три исхода, «ушёл» и заявка с её отказом. */
export const StudyRecordState = v.pipe(
  v.picklist(
    [
      'studying',
      'waiting',
      'programDone',
      'advanced',
      'notAdvanced',
      'unfinished',
      'left',
      'requested',
      'declined',
    ],
    'состояния записи',
  ),
  v.description(
    'Состояние записи: учится, ждёт старта потока, программа пройдена без итога, три исхода, «ушёл», заявка ждёт решения и заявка отклонена',
  ),
);

/** Состояние записи студента. */
export type StudyRecordStateName = v.InferOutput<typeof StudyRecordState>;
