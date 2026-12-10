import { F } from 'dmg-core';
import * as v from 'valibot';

/** Виды авторских работ в порядке окна: сначала курсы, затем модули. */
export const AUTHORED_KINDS = ['course', 'module'] as const;

/**
 * Авторская работа — карточка окна «Авторство»: курс (модулей в программе)
 * или опубликованный модуль и сколько потоков по ней шло. Описание, этапы и
 * статусы в данные не идут.
 */
export const AuthoredItemVo = v.object({
  kind: v.pipe(v.picklist(AUTHORED_KINDS), v.description('Курс или модуль')),
  title: v.pipe(v.string(), v.description('Название работы')),
  modules: v.pipe(
    v.optional(F.int('Модулей в программе курса')),
    v.description('Только у курса'),
  ),
  streams: v.pipe(
    v.optional(F.int('Потоков по работе')),
    v.description(
      'Потоков по модулям курса или по модулю; чтение потоков не удалось — нет',
    ),
  ),
});

/** Авторская работа в окне «Авторство». */
export type AuthoredItemVo = v.InferOutput<typeof AuthoredItemVo>;
