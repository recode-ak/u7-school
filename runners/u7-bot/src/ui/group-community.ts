import type { StudentGroupKey } from '@u7-scl/domain/stream/contract';
import type { UserCommunity } from '@u7-scl/domain/user/contract';
import type { TelegramPeople } from './telegram-people';

/** Ключ домена группы сообщества: школа (`user`) или группа студентов школы (`stream`). */
export type CommunityKey = UserCommunity | StudentGroupKey;

/**
 * Порты перевода `Communities` (`keys`/`handles`/`people`/`members`): группа
 * сообщества ↔ ключ домена, личность Telegram ↔ uuid. Ключ приходит
 * параметром — школа и группа студентов школы отличаются только им; других
 * групп и ключей класс не знает.
 */
export class GroupCommunity {
  constructor(
    private readonly handle: string,
    private readonly key: CommunityKey,
    private readonly telegram: Pick<TelegramPeople, 'uuidOf' | 'peerOf'>,
  ) {}

  /** Группа сообщества → ключ домена; прочие группы — `undefined`. */
  async keyOf(handle: string): Promise<string | undefined> {
    return handle === this.handle ? this.key : undefined;
  }

  /** Ключ домена → группа сообщества; прочие ключи — `undefined`. */
  async handleOf(key: string): Promise<string | undefined> {
    return key === this.key ? this.handle : undefined;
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
