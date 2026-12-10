/** Строка выбора зоны: имя зоны IANA, город, полное описание и отметка текущей. */
export type TimeZoneRow = {
  readonly timeZone: string;
  readonly city: string;
  readonly line: string;
  readonly current: boolean;
};

/** Зона школы словами: город и смещение от UTC. */
export type SchoolZone = {
  readonly city: string;
  readonly offset: string;
};
