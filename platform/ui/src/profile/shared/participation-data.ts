import { F } from 'dmg-core';
import * as v from 'valibot';

/**
 * Сводка участия на карточке человека: сколько потоков учился, сколько вёл,
 * сколько курсов и опубликованных модулей написал. Ключ есть — достижение
 * есть; источника нет или чтение не удалось — ключа нет.
 */
export const ParticipationVo = v.object({
  student: v.pipe(
    v.optional(F.int('Потоков, где человек учился')),
    v.description('Участия в потоках; нет — человек не учился'),
  ),
  mentor: v.pipe(
    v.optional(F.int('Потоков, которые вёл человек')),
    v.description('Потоки ментора; нет — не вёл'),
  ),
  author: v.pipe(
    v.optional(
      v.object({
        courses: F.int('Курсов автора'),
        modules: F.int('Опубликованных модулей автора'),
      }),
    ),
    v.description('Авторство; нет ни курсов, ни модулей — нет'),
  ),
});

/** Сводка участия на карточке человека. */
export type ParticipationVo = v.InferOutput<typeof ParticipationVo>;
