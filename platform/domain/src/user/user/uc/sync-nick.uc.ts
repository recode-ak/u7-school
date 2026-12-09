import { allowAll, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { UserArDef } from '../user.ar';
import { UserErrors } from '../user.errors';

/**
 * Сверка ника с Telegram: вызывает раннер от имени самого человека
 * (`UserCaller`), `allowAll` явно. Раннер зовёт UC только при расхождении —
 * каждый вызов пишет журнал операций; Ar без изменения запись не трогает.
 */
export const SyncNickUcDef = UseCaseDef.define({
  name: 'syncNick',
  label: 'Сверить ник',
  description:
    'Записывает ник человека из Telegram: края обрезаются, пустой или отсутствующий снимает ник; тот же ник состояние не меняет.',
  type: 'command',
  aggregate: UserArDef,
  callers: ['user'],
  policy: allowAll,
  input: v.object({
    nick: v.optional(
      v.pipe(
        v.string(),
        v.description('Ник в Telegram; пустой или отсутствующий — ника нет'),
      ),
    ),
  }),
  output: v.object({}),
  errors: [UserErrors.NOT_FOUND],
});
