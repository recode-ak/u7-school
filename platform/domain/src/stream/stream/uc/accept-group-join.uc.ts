import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StreamArDef } from '../stream.ar';
import { StreamEvents } from '../stream.events';

/**
 * Вступление в группу студентов школы — команда сигнала сообщества. Студент
 * школы — есть живая запись студента; такому события нет. Без `userId`
 * вступивший не опознан (профиль не заведён) — он посторонний.
 *
 * Кого предупредить и на каких потоках, решает домен (`OutsiderWatchDcs`);
 * вызывающий — только система (MAN-11).
 */
export const AcceptGroupJoinUcDef = UseCaseDef.define({
  name: 'acceptGroupJoin',
  label: 'Принять вступление в группу студентов',
  description:
    'Принимает вступление в группу студентов школы: посторонним публикует событие на потоках менторов, у кого идёт набор или учёба.',
  type: 'command',
  aggregate: StreamArDef,
  callers: ['system'],
  policy: allowAll,
  input: v.object({
    userId: v.pipe(
      v.optional(F.uuid('пользователя')),
      v.description('Вступивший; нет — профиль не заведён'),
    ),
  }),
  output: v.pipe(v.optional(v.object({})), v.description('Без данных')),
  errors: [],
  emits: [StreamEvents.outsiderJoinedGroup],
});
