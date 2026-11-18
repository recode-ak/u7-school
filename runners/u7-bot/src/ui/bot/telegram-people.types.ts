import type { U7CallerResolver } from '@u7-scl/app';

/** Что `TelegramPeople` берёт у резолвера вызывающего. */
export type PeopleCallers = Pick<
  U7CallerResolver,
  'resolve' | 'resolveByTelegramId'
>;
