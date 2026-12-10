/** Строка выбора зоны: имя зоны IANA, город, полное описание и отметка текущей. */
export type TimeZoneRow = {
  readonly timeZone: string;
  readonly city: string;
  readonly line: string;
  readonly current: boolean;
};
