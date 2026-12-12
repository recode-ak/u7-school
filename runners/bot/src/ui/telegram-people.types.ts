import type { OpenSchoolCallerResolver } from '@o-scl/assembly';

/** Что `TelegramPeople` берёт у резолвера вызывающего. */
export type PeopleCallers = Pick<
  OpenSchoolCallerResolver,
  'resolve' | 'resolveByTelegramId'
>;
