import { GetUserUcDef } from '@u7-scl/domain/user/contract';
import { Visible } from '@u7-scl/fe-app';
import { ProfileSettingsScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type FieldChoices,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import type { ProfileSubject } from '../profile-subject.types';
import { TimeZoneChoices } from '../time-zone-choices';

type Screen = typeof ProfileSettingsScreenDef;

/**
 * Код «Настроек»: зона из записи субъекта, её город и смещение от UTC
 * сейчас; зоны нет — полей нет. Выбор города, своя зона и сброс остаются на
 * этом экране — он перечитывается и показывает новую зону. Сброс виден,
 * только пока зона задана. Часы — `now`, у сборки — системные.
 *
 * @see ./profile-settings.scode.test.ts
 */
export class ProfileSettingsScreenCode extends ScreenCode<
  Screen,
  ProfileSubject
> {
  override readonly actions: Partial<ActionSteps<Screen, ProfileSubject>> = {
    setZone: { done: () => ProfileSettingsScreenDef.at({}) },
    customZone: { done: () => ProfileSettingsScreenDef.at({}) },
    resetZone: {
      command: () => ({}),
      done: () => ProfileSettingsScreenDef.at({}),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Screen, ProfileSubject>
  > = {
    resetZone: ({ data }) => Visible.when(data.timeZone !== undefined),
  };

  constructor(private readonly now: () => number = Date.now) {
    super();
  }

  override async load({
    read,
    context,
  }: LoadContext<Screen, ProfileSubject>): Promise<
    Result<DataOf<Screen>, DomainError>
  > {
    if (context.subject === undefined) {
      throw new Error('profileSettings без субъекта');
    }
    const user = await read(GetUserUcDef, { uuid: context.subject.uuid });
    if (!user.ok) return user;
    const zone = user.value.timeZone;
    return ok(
      zone === undefined
        ? {}
        : {
            timeZone: zone,
            zoneLabel: TimeZoneChoices.labelOf(zone),
            zoneOffset: TimeZoneChoices.offsetOf(zone, this.now()),
          },
    );
  }

  override choices(name: string): FieldChoices {
    return name === 'setZone'
      ? { timeZone: TimeZoneChoices.list(this.now()) }
      : {};
  }
}
