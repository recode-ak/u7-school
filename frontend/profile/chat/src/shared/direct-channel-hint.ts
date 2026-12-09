import type { ActionView } from 'dmg-ui';
import type { TextBuilder } from 'dmg-ui/chat-ui';
import type { ContactLinks } from './contact-links';

/**
 * Строка о недоступности человека в личке. Решение и причина — из
 * доступности действия «Написать» (`DirectChannelGate` в коде экрана): вид
 * только показывает отключённое действие. Есть ник — отдельная подсказка
 * нажать на него; нет ника — подсказку и кнопку группы даёт `ContactLinks`.
 */
export class DirectChannelHint {
  private constructor(
    private readonly reason: string | undefined,
    private readonly contact: ContactLinks,
  ) {}

  /** Подсказка по действию `name` среди `actions`; `contact` — связь с этим человеком. */
  static of(
    actions: readonly Pick<ActionView, 'name' | 'availability'>[],
    name: string,
    contact: ContactLinks,
  ): DirectChannelHint {
    const { availability } =
      actions.find((action) => action.name === name) ?? {};
    return new DirectChannelHint(
      availability?.kind === 'disabled' ? availability.text : undefined,
      contact,
    );
  }

  /** Действие отключено: человеку недоступна личка через бота. */
  get active(): boolean {
    return this.reason !== undefined;
  }

  /** Дописывает абзац с причиной; действие доступно — ничего. */
  appendTo(text: TextBuilder): void {
    if (this.reason === undefined) return;
    text.paragraph().text(`🚫 ${this.reason}.`);
    if (this.contact.hasNick) text.line().text('Напиши лично — нажми на ник.');
  }
}
