/** Инициатор ухода — поле payload `StudentEvents.abandoned`. */
export type Who = 'self' | 'mentor';
/** Причина ухода — поле payload `StudentEvents.abandoned`. */
export type Cause = 'voluntary' | 'inactivity' | 'by_mentor';

/** Адресат уведомления об уходе: ментор потока или сам ушедший студент. */
export type Recipient = {
  readonly mentorId?: string;
  readonly userId?: string;
};
