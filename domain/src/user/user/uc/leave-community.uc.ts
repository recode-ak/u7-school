import { allowAll, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { UserArDef } from '../user.ar';
import { UserErrors } from '../user.errors';
import { UserCommunityName, UserState } from '../user.state';

/**
 * Выход сообщества — системная команда канала (вступление в группу); права
 * субъекта не проверяются: `allowAll` явно, вызывает только `system`.
 */
export const LeaveCommunityUcDef = UseCaseDef.define({
  name: 'leaveCommunity',
  label: 'Выйти из сообщества',
  description:
    'Снимает роль сообщества (выход из канала); нет роли — состояние не меняется.',
  type: 'command',
  aggregate: UserArDef,
  callers: ['system'],
  policy: allowAll,
  input: v.object({
    userId: UserState.entries.uuid,
    community: UserCommunityName,
  }),
  output: v.object({}),
  errors: [UserErrors.NOT_FOUND],
});
