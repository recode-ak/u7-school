import type { OpenSchoolCallerResolver } from '@o-scl/assembly';

export type SchoolPersonPlacesSpec = {
  readonly callers: Pick<OpenSchoolCallerResolver, 'resolve'>;
  /** Зона школы: когда у человека своей нет или человека нет. */
  readonly timeZone: string;
  readonly locale: string;
};
