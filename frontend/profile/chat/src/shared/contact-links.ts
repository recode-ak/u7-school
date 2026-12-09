import type { PersonVo } from '@u7-scl/ui';
import type { MessageLink, TextBuilder, ViewKit } from 'dmg-ui/chat-ui';

/** Слова связи с человеком — одно место на все экраны. */
const CONTACT_TEXTS = {
  nick: '💬 Ник:',
  write: '✉️ Написать',
  community: '👥 Группа сообщества',
  noNick:
    'Ника в Telegram нет, напрямую не написать. Можно связаться в группе сообщества школы (кнопка ниже) или, если вы учитесь в одном потоке, — в группе потока.',
} as const;

/** Ник, из которого строится адрес: латиница, цифры, «_». Иное — как ника нет. */
const NICK = /^[A-Za-z0-9_]+$/;

/** Хост адреса ника — фиксированный: ник приходит из Telegram. */
const NICK_HOST = 'https://t.me/';

/**
 * Связь с человеком в беседе: ник — строка-ссылка и кнопка «Написать»; ника
 * нет — подсказка и кнопка группы сообщества. Адрес строится только здесь и
 * только из ника допустимого вида: чужой текст адресом не станет. Методы
 * дописывают одну строку без переводов по краям — места строк решает вид.
 *
 * @see ./contact-links.test.ts
 */
export class ContactLinks {
  private constructor(
    /** Ник допустимого вида; иначе — как ника нет. */
    private readonly nick: string | undefined,
    private readonly communityUrl: string,
  ) {}

  /** Связь с человеком `person`; без ника ведёт в сообщество `communityUrl`. */
  static of(person: PersonVo, communityUrl: string): ContactLinks {
    const { nick } = person;
    return new ContactLinks(
      nick !== undefined && NICK.test(nick) ? nick : undefined,
      communityUrl,
    );
  }

  /** Есть ли ник, по которому писать напрямую: от него зависят строки вида. */
  get hasNick(): boolean {
    return this.nick !== undefined;
  }

  /** Строка «💬 Ник: @ник» со ссылкой; ника нет — ничего. */
  appendNick(text: TextBuilder): void {
    if (this.nick === undefined) return;
    text
      .bold(CONTACT_TEXTS.nick)
      .text(' ')
      .link(`@${this.nick}`, `${NICK_HOST}${this.nick}`);
  }

  /** Подсказка, как связаться без ника; ник есть — ничего. */
  appendHint(text: TextBuilder): void {
    if (this.nick !== undefined) return;
    text.text(CONTACT_TEXTS.noNick);
  }

  /** Кнопка-ссылка: «Написать» по нику, без ника — группа сообщества. */
  links(kit: Pick<ViewKit, 'link'>): MessageLink[] {
    return this.nick === undefined
      ? [kit.link(CONTACT_TEXTS.community, this.communityUrl)]
      : [kit.link(CONTACT_TEXTS.write, `${NICK_HOST}${this.nick}`)];
  }
}
