import { ListGroupOutsidersUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { GroupOutsidersScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  Availability,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import { RowLabel } from '../shared/row-label';

type Outsiders = typeof GroupOutsidersScreenDef;

const ROW_PREFIX = '🚪 Исключить: ';

/** Подпись строки без имени: профиля нет или чтение отказало. */
const NO_NAME = 'без имени';

/**
 * Код экрана «Участники без основания»: строки — из `ListGroupOutsidersUcDef`
 * в порядке домена, имя и ник — одним чтением `GetUsersByIdsUcDef` (отказ или
 * нет профиля — строка без имени). Исключение берёт участника из строки;
 * `NOT_OUTSIDER`, `HAS_BASIS` и `NOT_FOUND` перехвачены — список перечитывается,
 * строка исчезает. Основания и право считает домен.
 *
 * @see ./group-outsiders.scode.test.ts
 */
export class GroupOutsidersScreenCode extends ScreenCode<Outsiders> {
  override readonly actions: Partial<ActionSteps<Outsiders>> = {
    exclude: {
      command: ({ input }) => ({ participantId: input.participantId }),
      done: () => GroupOutsidersScreenDef.at({}),
      caught: () => GroupOutsidersScreenDef.at({}),
    },
  };

  override readonly availability: Partial<AvailabilityFns<Outsiders>> = {
    exclude: ({ data }) =>
      data.outsiders.length === 0 ? Availability.hidden() : Availability.yes(),
  };

  override async load({
    read,
  }: LoadContext<Outsiders>): Promise<Result<DataOf<Outsiders>, DomainError>> {
    const list = await read(ListGroupOutsidersUcDef, {});
    if (!list.ok) return list;
    if (list.value.length === 0) return ok({ outsiders: [] });
    const users = await read(GetUsersByIdsUcDef, {
      userIds: list.value.map((row) => row.userId),
    });
    const profiles = users.ok ? users.value : [];
    return ok({
      outsiders: list.value.map((row) => {
        const user = profiles.find((one) => one.uuid === row.userId);
        return {
          participantId: row.key,
          label: RowLabel.fit(`${ROW_PREFIX}${user?.name ?? NO_NAME}`),
          ...(user === undefined ? {} : { name: user.name }),
          ...(user?.nick === undefined ? {} : { nick: user.nick }),
          since: row.since,
        };
      }),
    });
  }
}
