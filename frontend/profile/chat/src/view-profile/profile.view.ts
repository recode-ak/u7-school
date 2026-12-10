import { LocalZone } from '@u7-scl/kernel';
import { ProfileScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder, ViewRows } from 'dmg-ui/chat-ui';
import { ContactLinks } from '../shared/contact-links';
import { ParticipationText } from '../shared/participation-text';

/** Первая строка своей карточки. */
const OWN_TITLE = 'Это твой профиль';
/** Первая строка чужой карточки, следом — имя. */
const OTHER_TITLE = 'Профиль пользователя';

/**
 * Карточка профиля в беседе: чей профиль, имя (временное — как есть), ник,
 * дата в школе, сводка участия (`ParticipationText`) и отзывы; пустые строки
 * скрыты. Строки одинаковы для владельца и чужого, кроме первой; чужому —
 * связь (`ContactLinks`: ник строкой, без ника подсказка и кнопка группы). Кнопки
 * рядами: правки рядом, окна рядом, «Отзывы» отдельно. Дата — по зоне места
 * беседы.
 *
 * @see ./profile.view.test.ts
 */
export const ProfileView = ScreenPresenter.of(ProfileScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) return kit.message(ProfileScreenDef.label);
    const contact = ContactLinks.of(data.person, data.communityUrl);
    const zone = LocalZone.of(context.timeZone);

    const text = new TextBuilder()
      .text(data.owner ? OWN_TITLE : OTHER_TITLE)
      .line()
      .bold(`👤 ${data.person.name}`);

    text.paragraph();
    if (contact.hasNick) {
      contact.appendNick(text);
      text.line();
    }
    text.bold('📅 В школе с:').text(` ${zone.formatDate(data.createdAt)}`);
    const participation = ParticipationText.lines(data.participation);
    participation.forEach((line, at) => {
      if (at === 0) text.paragraph();
      else text.line();
      text.text(line);
    });

    if (data.reviewsReceived !== undefined) {
      text
        .paragraph()
        .bold('📥 Отзывов получено:')
        .text(` ${data.reviewsReceived}`);
    }

    const options = ViewRows.of(kit.options)
      .join('me', ['rename', 'settings'])
      .join('windows', ['study', 'mentoring', 'authoring']).options;
    if (data.owner) return kit.message(text.build(), options);
    if (!contact.hasNick) {
      text.paragraph();
      contact.appendHint(text);
    }
    return kit.message(text.build(), options, contact.links(kit));
  },
});
