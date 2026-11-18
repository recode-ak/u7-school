import { allowAll, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { UserArDef } from '../user.ar';
import { UserErrors } from '../user.errors';
import { UserCommunityName, UserState } from '../user.state';

/**
 * Вход сообщества — системная команда канала (вступление в группу); права
 * субъекта не проверяются: `allowAll` явно, вызывает только `system`.
 */
export const JoinCommunityUcDef = UseCaseDef.define({
  name: 'joinCommunity',
  label: 'Войти в сообщество',
  description:
    'Выдаёт роль сообщества (вход из канала сообщества); повтор состояние не меняет.',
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
