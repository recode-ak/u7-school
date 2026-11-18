import type { UserCommunity } from '@u7-scl/domain/user/contract';
import type { TelegramPeople } from './telegram-people';

/** Ключ домена сообщества школы (`UserCommunityName`). */
const SCHOOL_KEY: UserCommunity = 'school';

/**
 * Порты перевода `Communities`: группа сообщества школы ↔ ключ домена,
 * личность Telegram ↔ uuid. Других групп и ключей не знает.
 */
export class OpenSchoolCommunity {
  constructor(
    private readonly handle: string,
    private readonly telegram: Pick<TelegramPeople, 'uuidOf' | 'peerOf'>,
  ) {}

  /** Группа сообщества → `school`; прочие группы — `undefined`. */
  async keyOf(handle: string): Promise<string | undefined> {
    return handle === this.handle ? SCHOOL_KEY : undefined;
  }

  /** `school` → группа сообщества; прочие ключи — `undefined`. */
  async handleOf(key: string): Promise<string | undefined> {
    return key === SCHOOL_KEY ? this.handle : undefined;
  }

  /** Личность Telegram → uuid человека. */
  async people(member: string): Promise<string | undefined> {
    return this.telegram.uuidOf(member);
  }

  /** uuid человека → личность Telegram. */
  async members(person: string): Promise<string | undefined> {
    return this.telegram.peerOf(person);
  }
}
