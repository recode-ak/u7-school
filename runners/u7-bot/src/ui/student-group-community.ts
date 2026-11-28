import { STUDENT_GROUP_KEY } from '@u7-scl/domain/stream/contract';
import type { TelegramPeople } from './telegram-people';

/**
 * Порты перевода `Communities` для группы студентов школы (`keys`/`handles`/
 * `people`/`members`). Ключ домена — `STUDENT_GROUP_KEY` контракта `stream`;
 * группу не знает никто, кроме неё. Личность Telegram ↔ uuid делегирует
 * `TelegramPeople`, как школьный `OpenSchoolCommunity`.
 */
export class StudentGroupCommunity {
  constructor(
    private readonly handle: string,
    private readonly telegram: Pick<TelegramPeople, 'uuidOf' | 'peerOf'>,
  ) {}

  /** Группа студентов → `students`; прочие группы — `undefined`. */
  async keyOf(handle: string): Promise<string | undefined> {
    return handle === this.handle ? STUDENT_GROUP_KEY : undefined;
  }

  /** `students` → группа студентов; прочие ключи — `undefined`. */
  async handleOf(key: string): Promise<string | undefined> {
    return key === STUDENT_GROUP_KEY ? this.handle : undefined;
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
