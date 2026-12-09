import { allowAll, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { UserArDef, UserView } from '../user.ar';
import { UserErrors } from '../user.errors';
import { UserState } from '../user.state';

/**
 * Смена своей часовой зоны: субъект — сам человек, `allowAll` явно (чужую
 * запись не изменить по построению). Нет зоны во входе — сброс к зоне школы;
 * неизвестная зона отклоняется схемой входа.
 */
export const SetTimeZoneUcDef = UseCaseDef.define({
  name: 'setTimeZone',
  label: 'Сменить часовую зону',
  description:
    'Человек задаёт свою часовую зону или сбрасывает её к зоне школы; та же зона состояние не меняет.',
  type: 'command',
  aggregate: UserArDef,
  callers: ['user'],
  visible: true,
  policy: allowAll,
  input: v.object({
    timeZone: UserState.entries.timeZone,
  }),
  output: UserView,
  errors: [UserErrors.NOT_FOUND],
});
