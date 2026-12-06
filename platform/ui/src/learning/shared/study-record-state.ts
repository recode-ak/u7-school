import * as v from 'valibot';

/** Состояние записи студента в хабе и на экране прогресса: живые записи и три исхода плюс «ушёл». */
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
    ],
    'состояния записи',
  ),
  v.description(
    'Состояние записи: учится, ждёт старта потока, программа пройдена без итога, три исхода и «ушёл»',
  ),
);

/** Состояние записи студента. */
export type StudyRecordStateName = v.InferOutput<typeof StudyRecordState>;
