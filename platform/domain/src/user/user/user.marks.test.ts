import { describe, expect, test } from 'bun:test';
import { SensitiveMask } from 'dmg-core';
import { GetTelegramAddressesUcDef } from './uc/get-telegram-addresses.uc';
import { ListUsersUcDef } from './uc/list-users.uc';
import { RegisterGuestUcDef } from './uc/register-guest.uc';
import { RenameUserUcDef } from './uc/rename-user.uc';
import { SetTimeZoneUcDef } from './uc/set-time-zone.uc';
import { SyncNickUcDef } from './uc/sync-nick.uc';
import { UserErrors } from './user.errors';
import { UserState } from './user.state';

// Принцип открытых данных (D-124 dmg-core): имя, ник и telegramId во
// внутренних логах открыты, метки `F.sensitive` на них нет.
const mask = new SensitiveMask();

describe('user: персональные поля без метки F.sensitive', () => {
  test.each([
    { place: 'state: name', schema: UserState, path: 'name' },
    { place: 'state: telegramId', schema: UserState, path: 'telegramId' },
    { place: 'state: nick', schema: UserState, path: 'nick' },
    { place: 'state: timeZone', schema: UserState, path: 'timeZone' },
    {
      place: 'registerGuest: вход telegramId',
      schema: RegisterGuestUcDef.input,
      path: 'telegramId',
    },
    {
      place: 'registerGuest: вход name',
      schema: RegisterGuestUcDef.input,
      path: 'name',
    },
    {
      place: 'registerGuest: вход nick',
      schema: RegisterGuestUcDef.input,
      path: 'nick',
    },
    {
      place: 'renameUser: вход name',
      schema: RenameUserUcDef.input,
      path: 'name',
    },
    {
      place: 'setTimeZone: вход timeZone',
      schema: SetTimeZoneUcDef.input,
      path: 'timeZone',
    },
    {
      place: 'syncNick: вход nick',
      schema: SyncNickUcDef.input,
      path: 'nick',
    },
    {
      place: 'listUsers: вход name',
      schema: ListUsersUcDef.input,
      path: 'name',
    },
    {
      place: 'listUsers: вход telegramId',
      schema: ListUsersUcDef.input,
      path: 'telegramId',
    },
    {
      place: 'getTelegramAddresses: выход addresses[].telegramId',
      schema: GetTelegramAddressesUcDef.output,
      path: 'addresses.telegramId',
    },
    {
      place: 'ошибка TELEGRAM_ID_TAKEN: payload telegramId',
      schema: UserErrors.TELEGRAM_ID_TAKEN.payload,
      path: 'telegramId',
    },
  ])('$place', ({ schema, path }) => {
    expect(mask.isSensitive(schema, path)).toBe(false);
  });

  test('ошибка NOT_FOUND: payload без меток (ветка telegramId union)', () => {
    expect(mask.containsSensitive(UserErrors.NOT_FOUND.payload)).toBe(false);
  });
});
