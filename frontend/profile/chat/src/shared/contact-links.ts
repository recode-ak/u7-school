import type { PersonVo } from '@u7-scl/ui';
import type { MessageLink, TextBuilder, ViewKit } from 'dmg-ui/chat-ui';

/** Слова связи с человеком — одно место на все экраны. */
const CONTACT_TEXTS = {
  nick: '💬 Ник:',
  direct: '💬 Можно ответить и в личку:',
  community: '👥 Группа сообщества',
  directClosed:
    '✉️ Написать ему бот не сможет: личный чат с ботом закрыт. Напиши ему сам',
  directClosedNick: ' — ник в профиле.',
  directClosedNoNick: ', как найдёшь в профиле.',
  noNick:
    'Ника в Telegram нет, напрямую не написать. Можно связаться в группе сообщества школы (кнопка ниже) или, если вы учитесь в одном потоке, — в группе потока.',
} as const;

/** Ник, из которого строится адрес: латиница, цифры, «_». Иное — как ника нет. */
const NICK = /^[A-Za-z0-9_]+$/;

/** Хост адреса ника — фиксированный: ник приходит из Telegram. */
const NICK_HOST = 'https://t.me/';

/**
 * Связь с человеком в беседе: ник — строка-ссылка (кнопки нет, ник ведёт в
 * личный чат); ника нет — подсказка и кнопка группы сообщества. Адрес
 * строится только здесь и только из ника допустимого вида: чужой текст
 * адресом не станет. Методы дописывают одну строку без переводов по краям —
 * места строк решает вид.
 *
 * @see ./contact-links.test.ts
 */
export class ContactLinks {
  private constructor(
    /** Ник допустимого вида; иначе — как ника нет. */
    private readonly nick: string | undefined,
    private readonly communityUrl: string | undefined,
  ) {}

  /**
   * Связь с человеком `person`; без ника ведёт в сообщество `communityUrl`.
   * Без адреса сообщества кнопки группы нет — остаются ник и подсказка.
   */
  static of(person: PersonVo, communityUrl?: string): ContactLinks {
    return new ContactLinks(ContactLinks.validNick(person), communityUrl);
  }

  /** Человека нет (профиль не прочитан): связи нет, как у человека без ника. */
  static anonymous(): ContactLinks {
    return new ContactLinks(undefined, undefined);
  }

  /**
   * Строка-предложение написать в личку для текста без разметки (уведомление):
   * Telegram сам делает ник ссылкой. Ника допустимого вида нет — `undefined`.
   */
  static directLine(person: PersonVo): string | undefined {
    const nick = ContactLinks.validNick(person);
    return nick === undefined ? undefined : `${CONTACT_TEXTS.direct} @${nick}`;
  }

  private static validNick(person: PersonVo): string | undefined {
    const { nick } = person;
    return nick !== undefined && NICK.test(nick) ? nick : undefined;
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

  /**
   * Ник в скобках после имени — « (@ник)», ссылкой только ник; ника
   * допустимого вида нет — ничего. Для строки «Имя (@ник) …» в тексте карточки.
   */
  appendNickInline(text: TextBuilder): void {
    if (this.nick === undefined) return;
    text.text(' (').link(`@${this.nick}`, `${NICK_HOST}${this.nick}`).text(')');
  }

  /**
   * Строка «✉️ Написать ему бот не сможет…»: личный чат человека с ботом закрыт,
   * организатор пишет сам — «ник в профиле» или «как найдёшь в профиле».
   */
  appendDirectClosed(text: TextBuilder): void {
    text.text(
      `${CONTACT_TEXTS.directClosed}${this.hasNick ? CONTACT_TEXTS.directClosedNick : CONTACT_TEXTS.directClosedNoNick}`,
    );
  }

  /** Подсказка, как связаться без ника; ник есть — ничего. */
  appendHint(text: TextBuilder): void {
    if (this.nick !== undefined) return;
    text.text(CONTACT_TEXTS.noNick);
  }

  /** Кнопка-ссылка: ник — ссылка в тексте, кнопки нет; без ника — группа сообщества. */
  links(kit: Pick<ViewKit, 'link'>): MessageLink[] {
    return this.nick === undefined && this.communityUrl !== undefined
      ? [kit.link(CONTACT_TEXTS.community, this.communityUrl)]
      : [];
  }
}
