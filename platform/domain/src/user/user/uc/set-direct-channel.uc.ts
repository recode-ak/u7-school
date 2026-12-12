import { allowAll, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { UserArDef } from '../user.ar';
import { UserErrors } from '../user.errors';
import { UserDirectChannelName } from '../user.state';

/**
 * Признак личного канала бота от самого человека (написал в личку, заблокировал
 * бота): вызывает раннер тем же `UserCaller`, `allowAll` явно. Разово —
 * миграция переезда (`runners/moved-bot/scripts/mark-unreached.ts`) от имени
 * каждого, кто не открыл новый бот (D-DEBT-39).
 */
export const SetDirectChannelUcDef = UseCaseDef.define({
  name: 'setDirectChannel',
  label: 'Отметить личный канал',
  description:
    'Записывает, можно ли писать человеку в личку бота: open — написал боту, blocked — заблокировал бота или не открыл его (разовая миграция переезда, D-DEBT-39); тот же признак состояние не меняет.',
  type: 'command',
  aggregate: UserArDef,
  callers: ['user'],
  policy: allowAll,
  input: v.object({
    directChannel: UserDirectChannelName,
  }),
  output: v.object({}),
  errors: [UserErrors.NOT_FOUND],
});
