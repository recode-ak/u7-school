import type { StudyRecordStateName } from '@u7-scl/ui';

/** Положение учёбы из данных экрана. */
export type StudyStatusData = {
  readonly kind:
    | 'onTrack'
    | 'pause'
    | 'slowPace'
    | 'longPause'
    | 'awaitsOutcome';
  readonly days?: number;
};

/** Итог и выбывание — подписи по словарю домена (`stream.md` §5). */
const END_LINES: Readonly<Partial<Record<StudyRecordStateName, string>>> = {
  advanced: '✅ Модуль пройден',
  notAdvanced: '☑️ Модуль пройден, но не освоен',
  unfinished: '⏹ Модуль не пройден',
  left: '🚪 Ушёл из потока',
};

/** Часов в сутках. */
const DAY_HOURS = 24;

/**
 * Тексты строк состояния записи, положения учёбы и последнего занятия. Что
 * показывать, решает код экрана; здесь только слова и формат дней и часов.
 */
export class StudyStatusLines {
  private constructor() {}

  /** Строки в порядке показа; для записи без статуса и итога — пустой список. */
  static of(
    state: StudyRecordStateName,
    status: StudyStatusData | undefined,
    lastActivity: { readonly hours: number } | undefined,
  ): string[] {
    const end = END_LINES[state];
    const lines = end === undefined ? [] : [end];
    if (status !== undefined) lines.push(StudyStatusLines.status(status));
    if (lastActivity !== undefined) {
      lines.push(StudyStatusLines.lastSession(lastActivity.hours));
    }
    return lines;
  }

  private static status({ kind, days }: StudyStatusData): string {
    switch (kind) {
      case 'onTrack':
        return '🏃 Учёба идёт в темпе';
      case 'pause':
        return `⚠️ Пауза в учёбе: ${days} дн.`;
      case 'slowPace':
        return '⚠️ Темп ниже, чем у группы';
      case 'longPause':
        return `🛑 Долгая пауза: ${days} дн.`;
      case 'awaitsOutcome':
        return '⏳ Программа пройдена, ждёт итога';
    }
  }

  /** «📅 Последнее занятие»: меньше суток назад — в часах, иначе в днях. */
  private static lastSession(hours: number): string {
    const ago =
      hours < DAY_HOURS
        ? `${Math.max(1, Math.round(hours))} ч.`
        : `${Math.round(hours / DAY_HOURS)} дн.`;
    return `📅 Последнее занятие: ${ago} назад`;
  }
}
