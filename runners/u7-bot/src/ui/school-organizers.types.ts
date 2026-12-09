import type { Identified } from 'dmg-core';
import type { ApiApp } from 'dmg-core/app';
import type { TelegramPeople } from './telegram-people';

export type SchoolOrganizersSpec = {
  readonly api: Pick<ApiApp<Identified>, 'dispatch'>;
  readonly people: Pick<TelegramPeople, 'peerOf'>;
  readonly channel: string;
};
