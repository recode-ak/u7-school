import type { UserView } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import * as v from 'valibot';

/** Источники имени из записи человека: `default` — временное, `given` — задал сам. */
const NAME_SOURCES = [
  'default',
  'given',
] as const satisfies readonly NonNullable<UserView['nameSource']>[];

/** Состояния личного канала с ботом, которые видит экран: остальное решает домен. */
const DIRECT_CHANNELS = [
  'open',
  'blocked',
] as const satisfies readonly NonNullable<UserView['directChannel']>[];

/**
 * Человек в строке экрана: идентификатор, имя, ник, источник имени и признак
 * личного канала — то, что нужно, чтобы показать имя с пометкой (`PersonLabel`) и связаться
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
  directChannel: v.pipe(
    v.optional(v.picklist(DIRECT_CHANNELS)),
    v.description(
      'Личный канал с ботом: open — открыт, blocked — человек остановил бота; нет — неизвестно, считается открытым',
    ),
  ),
});

/** Группа сообщества школы в примерах входов: адрес связи без ника. */
export const PERSON_EXAMPLE_COMMUNITY = 'https://t.me/+communityInvite';

/** Человек в строке экрана. */
export type PersonVo = v.InferOutput<typeof PersonVo>;

/**
 * Человек и адрес сообщества школы — то, с чем строится связь с ним
 * (`ContactLinks`): ник — ссылка, без ника — группа сообщества. Входные
 * экраны кладут пару целиком, чтобы не было «человек есть, адреса нет».
 */
export const PersonContactVo = v.object({
  person: PersonVo,
  communityUrl: v.pipe(
    v.string(),
    v.description('Ссылка на группу сообщества школы — связь без ника'),
  ),
});

/** Человек со ссылкой на сообщество. */
export type PersonContactVo = v.InferOutput<typeof PersonContactVo>;

/** Сборка контакта человека для примеров входных экранов: группа сообщества школы. */
export class PersonContactExample {
  private constructor() {}

  /** Контакт человека `person` с группой сообщества примеров. */
  static of(person: PersonVo): PersonContactVo {
    return { person, communityUrl: PERSON_EXAMPLE_COMMUNITY };
  }
}
