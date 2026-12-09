import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { UserArDef, UserView } from '../user.ar';
import { UserErrors } from '../user.errors';
import { UserName } from '../user-name';

/**
 * Смена своего имени: субъект — сам человек (`UserCaller`), чужую запись не
 * изменить по построению — права не проверяются, `allowAll` явно. Правило
 * имени — схема входа `UserName`: непригодное отклоняется до Ar.
 */
export const RenameUserUcDef = UseCaseDef.define({
  name: 'renameUser',
  label: 'Сменить имя',
  description:
    'Человек задаёт своё имя: вход очищается и проверяется правилом имени, источник имени становится «задано человеком». То же имя, уже заданное человеком, состояние не меняет.',
  type: 'command',
  aggregate: UserArDef,
  callers: ['user'],
  visible: true,
  policy: allowAll,
  input: v.object({
    name: F.meaning(UserName, {
      label: 'Имя',
      hint: 'Как к тебе обращаться',
      example: 'Марина Иванова',
    }),
  }),
  output: UserView,
  errors: [UserErrors.NOT_FOUND],
});
