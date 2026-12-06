import type { StreamView } from '@u7-scl/domain/stream/contract';

/** Статус потока, как он приходит в ответе чтения. */
export type StreamStatusName = StreamView['status'];

/**
 * Пометки статуса потока: значок строки списка потоков, подпись статуса
 * карточки и слова легенды. Канал берёт легенду и подпись из данных — таблицу пометок он
 * не дублирует.
 */
const STATUS: Readonly<
  Record<StreamStatusName, { mark: string; label: string; legend: string }>
> = {
  enrollment: { mark: '🟡', label: 'Набор открыт', legend: 'идёт набор' },
  active: { mark: '🔵', label: 'Идёт обучение', legend: 'идёт обучение' },
  completed: { mark: '🟢', label: 'Завершён', legend: 'завершён' },
  archived: { mark: '⚫', label: 'Архивирован', legend: 'в архиве' },
};

/** Порядок статусов в легенде: от набора к архиву. */
const LEGEND_ORDER: readonly StreamStatusName[] = [
  'enrollment',
  'active',
  'completed',
  'archived',
];

/** Легенда пометок статуса — строка под списком каталога. */
const LEGEND = LEGEND_ORDER.map(
  (status) => `${STATUS[status].mark} — ${STATUS[status].legend}`,
).join('   ');

/** Пометки статуса потока: значок, подпись карточки и легенда списков потоков. */
export class StreamStatusMarks {
  private constructor() {}

  /** Значок статуса строки списка потоков. */
  static mark(status: StreamStatusName): string {
    return STATUS[status].mark;
  }

  /** Подпись статуса карточки: значок и словами. */
  static label(status: StreamStatusName): string {
    return `${STATUS[status].mark} ${STATUS[status].label}`;
  }

  /** Легенда пометок статуса — строка под списком каталога. */
  static legend(): string {
    return LEGEND;
  }
}
