import type { Timestamp } from 'dmg-core';

/**
 * Правка потока: не прислано — не менять, `null` — очистить необязательное
 * поле. Старт — моментом UTC: дату и время по зоне школы переводит экран,
 * Ar зон не знает.
 */
export type StreamEdit = {
  readonly title?: string;
  readonly description?: string;
  readonly venue?: string | null;
  readonly goal?: string | null;
  readonly result?: string | null;
  readonly rules?: string | null;
  readonly targetAudience?: string | null;
  readonly additional?: string | null;
  readonly startDate?: Timestamp;
  readonly enrollmentKey?: string | null;
};

/** Поле правки потока: текст, место встречи, дата старта или кодовое слово. */
export type EditableField = keyof StreamEdit;
