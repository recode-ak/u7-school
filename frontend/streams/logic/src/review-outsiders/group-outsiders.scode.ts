import { ListGroupOutsidersUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { RowLabel } from '@u7-scl/fe-app';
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

type Outsiders = typeof GroupOutsidersScreenDef;

const ROW_PREFIX = '🚪 Исключить: ';
const KEEP_PREFIX = '✅ Оставить: ';

/** Подпись строки без имени: профиля нет или чтение отказало. */
const NO_NAME = 'без имени';

/** Перечитать список после решения и после отказа «уже решено». */
const reread = () => ({
  command: ({ input }: { readonly input: { participantId: string } }) => ({
    participantId: input.participantId,
  }),
  done: () => GroupOutsidersScreenDef.at({}),
  caught: () => GroupOutsidersScreenDef.at({}),
});

/** Действие строки видно, пока список не пуст. */
const whileListed = ({ data }: { readonly data: DataOf<Outsiders> }) =>
  data.outsiders.length === 0 ? Availability.hidden() : Availability.yes();

/**
 * Код экрана «Участники без основания»: строки — из `ListGroupOutsidersUcDef`
 * в порядке домена, имя и ник — одним чтением `GetUsersByIdsUcDef` (отказ или
 * нет профиля — строка без имени). `directClosed` строки — личный чат с ботом
 * закрыт (`directChannel: 'blocked'`); профиля нет — `false`. Строки «Оставить» (`keepRows`) — те же люди
 * тем же проходом. «Исключить» и «Оставить» берут участника из строки;
 * `NOT_OUTSIDER`, `HAS_BASIS` и `NOT_FOUND` перехвачены — список перечитывается,
 * строка исчезает. Основания и право считает домен.
 *
 * @see ./group-outsiders.scode.test.ts
 */
export class GroupOutsidersScreenCode extends ScreenCode<Outsiders> {
  override readonly actions: Partial<ActionSteps<Outsiders>> = {
    exclude: reread(),
    keep: reread(),
  };

  override readonly availability: Partial<AvailabilityFns<Outsiders>> = {
    exclude: whileListed,
    keep: whileListed,
  };

  override async load({
    read,
  }: LoadContext<Outsiders>): Promise<Result<DataOf<Outsiders>, DomainError>> {
    const list = await read(ListGroupOutsidersUcDef, {});
    if (!list.ok) return list;
    if (list.value.length === 0) return ok({ outsiders: [], keepRows: [] });
    const users = await read(GetUsersByIdsUcDef, {
      userIds: list.value.map((row) => row.userId),
    });
    const profiles = users.ok ? users.value : [];
    const people = list.value.map((row) => ({
      row,
      user: profiles.find((one) => one.uuid === row.userId),
    }));
    return ok({
      outsiders: people.map(({ row, user }) => ({
        participantId: row.key,
        label: RowLabel.fit(`${ROW_PREFIX}${user?.name ?? NO_NAME}`),
        ...(user === undefined ? {} : { name: user.name }),
        ...(user?.nick === undefined ? {} : { nick: user.nick }),
        since: row.since,
        directClosed: user?.directChannel === 'blocked',
      })),
      keepRows: people.map(({ row, user }) => ({
        participantId: row.key,
        label: RowLabel.fit(`${KEEP_PREFIX}${user?.name ?? NO_NAME}`),
      })),
    });
  }
}
