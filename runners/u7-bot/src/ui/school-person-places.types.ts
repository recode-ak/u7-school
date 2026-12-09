import type { U7CallerResolver } from '@u7-scl/assembly';

export type SchoolPersonPlacesSpec = {
  readonly callers: Pick<U7CallerResolver, 'resolve'>;
  /** Зона школы: когда у человека своей нет или человека нет. */
  readonly timeZone: string;
  readonly locale: string;
};
