import { PersonLabel } from '@u7-scl/fe-app';
import type { ProfileMessageScreenDef } from '@u7-scl/ui';
import type { ActionView, DataOf } from 'dmg-ui';
import {
  type MessageLink,
  TextBuilder,
  type ViewKit,
  type ViewOption,
} from 'dmg-ui/chat-ui';
import { ContactLinks } from './contact-links';
import { DirectChannelHint } from './direct-channel-hint';

/** Просьба набрать текст: основное действие формы — отправка сразу. */
const ASK_TEXT = 'Напиши сообщение — бот передаст его человеку.';

/** Вид формы: данные адресата и доступность действия `send`. */
type RecipientForm = {
  readonly data: DataOf<typeof ProfileMessageScreenDef>;
  readonly actions: readonly Pick<ActionView, 'name' | 'availability'>[];
};

/**
 * Текст и ссылки форм «Написать» и «Ответить»: адресат в шапке, просьба набрать
 * текст. Отправка отключена (адресат остановил бота) — вместо просьбы причина
 * и другой путь связи: ник строкой или, без ника, подсказка и группа
 * сообщества. Так у человека нет тупика, когда «Назад» нет.
 */
export class MessageRecipientText {
  private constructor(
    private readonly data: DataOf<typeof ProfileMessageScreenDef>,
    private readonly contact: ContactLinks,
    private readonly hint: DirectChannelHint,
  ) {}

  /** Тексты формы по виду `form`. */
  static of(form: RecipientForm): MessageRecipientText {
    const contact = ContactLinks.of(form.data.person, form.data.communityUrl);
    return new MessageRecipientText(
      form.data,
      contact,
      DirectChannelHint.of(form.actions, 'send', contact),
    );
  }

  /** Варианты формы без кнопки отправки: текст набирают сразу. */
  static withoutSend(options: readonly ViewOption[]): readonly ViewOption[] {
    return options.filter(
      (option) => !('name' in option && option.name === 'send'),
    );
  }

  /** Текст формы: шапка `title` с именем адресата и просьба либо причина отказа. */
  text(title: string): TextBuilder {
    const text = new TextBuilder().bold(
      `${title} ${PersonLabel.of(this.data.person)}`,
    );
    if (!this.hint.active) return text.paragraph().text(ASK_TEXT);
    this.hint.appendTo(text);
    text.paragraph();
    if (this.contact.hasNick) this.contact.appendNick(text);
    else this.contact.appendHint(text);
    return text;
  }

  /** Кнопки-ссылки: отправка отключена, а ника нет — группа сообщества. */
  links(kit: Pick<ViewKit, 'link'>): MessageLink[] {
    return this.hint.active ? this.contact.links(kit) : [];
  }
}
