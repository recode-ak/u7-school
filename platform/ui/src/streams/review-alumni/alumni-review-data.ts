import { F } from 'dmg-core';
import * as v from 'valibot';

/** Строка списка «Пересмотра выпускников»: человек, поток и выбор последнего выпуска. */
export const AlumniRow = v.object({
  userId: F.uuid('выпускника'),
  name: v.optional(
    v.pipe(v.string(), v.description('Имя выпускника; профиля нет — поля нет')),
  ),
  streamTitle: F.string('Название потока выпуска'),
  lastStudiedAt: F.timestamp('последнего выпуска'),
  nextPreference: F.picklist(
    ['wants_next', 'wants_repeat', 'undecided'],
    'Выбор выпускника «что дальше»',
  ),
});

/** Срок пересмотра в примерах, месяцев. */
export const ALUMNI_REVIEW_MONTHS_EXAMPLE = 6;

/** Выпускники примеров: давний первым (UTC). */
export const ALUMNI_EXAMPLE_ROWS = [
  {
    userId: '00000000-0000-4000-8000-0000000a0011',
    name: 'Аскар Жумабаев',
    streamTitle: 'Fullstack JavaScript — осень',
    lastStudiedAt: Date.UTC(2026, 5, 2, 9, 35),
    nextPreference: 'wants_next',
  },
  {
    userId: '00000000-0000-4000-8000-0000000a0012',
    name: 'Иван Петров',
    streamTitle: 'Fullstack JavaScript — весна',
    lastStudiedAt: Date.UTC(2026, 2, 15, 9, 35),
    nextPreference: 'wants_repeat',
  },
  {
    userId: '00000000-0000-4000-8000-0000000a0013',
    name: 'Айгерим Нурлан',
    streamTitle: 'Fullstack JavaScript — зима',
    lastStudiedAt: Date.UTC(2026, 0, 20, 9, 35),
    nextPreference: 'undecided',
  },
] as const;

/** `count` выпускников для примера полной пачки: имена по номеру, выпуск — по одному дню назад. */
export const alumniExampleRows = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    userId: `00000000-0000-4000-8000-0000000a01${String(index).padStart(2, '0')}`,
    name: `Выпускник ${index + 1}`,
    streamTitle: 'Fullstack JavaScript — зима',
    lastStudiedAt: Date.UTC(2026, 0, 20 + index, 9, 35),
    nextPreference: 'undecided' as const,
  }));
