import { F } from 'dmg-core';
import * as v from 'valibot';

/** Названий в каждом списке окна «Авторство»; остальные — числом «ещё N». */
export const AUTHORING_TITLES_SHOWN = 10;

/** Список авторских работ: первые названия и общее число. */
export const AuthoredListVo = v.object({
  titles: v.pipe(
    v.array(v.string()),
    v.maxLength(AUTHORING_TITLES_SHOWN),
    v.description('Первые названия в порядке домена'),
  ),
  total: F.int('Всего работ'),
});

/** Список авторских работ в окне «Авторство». */
export type AuthoredListVo = v.InferOutput<typeof AuthoredListVo>;
