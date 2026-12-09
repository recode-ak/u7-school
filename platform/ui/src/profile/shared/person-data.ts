import type { UserView } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import * as v from 'valibot';

/** Источники имени из записи человека: `default` — временное, `given` — задал сам. */
const NAME_SOURCES = [
  'default',
  'given',
] as const satisfies readonly NonNullable<UserView['nameSource']>[];

/**
 * Человек в строке экрана: идентификатор, имя, ник и источник имени — то, что
 * нужно, чтобы показать имя с пометкой (`PersonLabel`) и связаться
 * (`ContactLinks`). Экраны кладут его в свои данные как есть;
 * Telegram-идентификатор и роли сюда не идут.
 */
export const PersonVo = v.object({
  uuid: F.uuid('человека'),
  name: v.pipe(
    v.string(),
    v.description('Имя человека; временное — имя по умолчанию записи'),
  ),
  nick: v.pipe(
    v.optional(v.string()),
    v.description('Ник в Telegram без «@»; нет — ника нет'),
  ),
  nameSource: v.pipe(
    v.optional(v.picklist(NAME_SOURCES)),
    v.description(
      'Источник имени: default — временное, given — задано человеком; нет — имя из Telegram',
    ),
  ),
});

/** Человек в строке экрана. */
export type PersonVo = v.InferOutput<typeof PersonVo>;
