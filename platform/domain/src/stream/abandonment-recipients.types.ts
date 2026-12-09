import type * as v from 'valibot';
import type { AbandonDetailsVo } from './student/student.state';

/** Инициатор ухода — поле payload `StudentEvents.abandoned`; словарь — `AbandonDetailsVo`. */
export type Who = v.InferOutput<typeof AbandonDetailsVo>['who'];

/** Адресат уведомления об уходе: ментор потока или сам ушедший студент. */
export type Recipient = {
  readonly mentorId?: string;
  readonly userId?: string;
};
