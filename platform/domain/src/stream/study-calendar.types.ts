import type { Timestamp } from 'dmg-core';

/** Занятость по календарю школы: различные дни, недели и длиннейшая серия соседних недель. */
export type StudyActivity = {
  readonly days: number;
  readonly weeks: number;
  readonly longestStreak: number;
};

/** Отрезок времени `[from, to]`, границы включительно. */
export type StudySpan = {
  readonly from: Timestamp;
  readonly to: Timestamp;
};
