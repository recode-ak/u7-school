import { UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { UserArDef, UserView } from '../user.ar';
import { UserErrors } from '../user.errors';
import { UserPolicy } from '../user.policy';
import { UserRules } from '../user.rules';
import { UserState } from '../user.state';

/**
 * Регистрация гостя: право — администратор, telegramId должен быть свободен
 * (правило `telegramIdFree`, держателя ищет `load`). Имя и ник — сырые из
 * Telegram: непригодное имя и пустой ник схема пропускает, решает агрегат.
 */
export const RegisterGuestUcDef = UseCaseDef.define({
  name: 'registerGuest',
  label: 'Зарегистрировать гостя',
  description:
    'Создаёт пользователя с ролью GUEST на свободный telegramId: имя из Telegram (непригодное или пустое — «Без имени») и необязательный ник; личный канал бота открыт.',
  type: 'command',
  aggregate: UserArDef,
  callers: ['user'],
  policy: UserPolicy.rules.canRegisterGuest,
  rules: [UserRules.rules.telegramIdFree],
  input: v.object({
    telegramId: UserState.entries.telegramId,
    name: v.optional(
      v.pipe(
        v.string(),
        v.description(
          'Имя из Telegram как есть; непригодное или пустое — имя по умолчанию',
        ),
      ),
    ),
    nick: v.optional(v.pipe(v.string(), v.description('Ник в Telegram'))),
  }),
  output: UserView,
  errors: [UserErrors.TELEGRAM_ID_TAKEN],
});
