import { PersonLabel } from '@u7-scl/fe-app';
import { LocalZone } from '@u7-scl/kernel';
import { ProfileScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder, ViewRows } from 'dmg-ui/chat-ui';
import { AchievementWords } from '../shared/achievement-words';
import { ContactLinks } from '../shared/contact-links';
import { DirectChannelHint } from '../shared/direct-channel-hint';
import { StudyOutcomeText } from '../shared/study-outcome-text';

/** Пометка владельцу: строки ниже — те же, что видят другие. */
const OWNER_NOTE = 'ℹ️ Так твой профиль видят другие.';

/**
 * Карточка профиля в беседе: имя с пометкой, ник, дата в школе, достижения,
 * потоки и отзывы; пустые строки скрыты. Строки одинаковы для владельца и
 * чужого: владельцу — только пометка «так видят другие», чужому — связь
 * (`ContactLinks`: ник строкой, без ника подсказка и кнопка группы), строка о
 * недоступности в личке, если человек остановил бота. Кнопки рядами: правки
 * рядом, окна рядом, «Отзывы» и «Написать» отдельно. Дата — по зоне места
 * беседы.
 *
 * @see ./profile.view.test.ts
 */
export const ProfileView = ScreenPresenter.of(ProfileScreenDef, {
  render: ({ data, actions, context }, kit) => {
    if (data === undefined) return kit.message(ProfileScreenDef.label);
    const contact = ContactLinks.of(data.person, data.communityUrl);
    const zone = LocalZone.of(context.timeZone);

    const text = new TextBuilder().bold(`👤 ${PersonLabel.of(data.person)}`);
    if (data.owner) text.line().text(OWNER_NOTE);

    text.paragraph();
    if (contact.hasNick) {
      contact.appendNick(text);
      text.line();
    }
    text.bold('📅 В школе с:').text(` ${zone.formatDate(data.createdAt)}`);
    if (data.achievements.length > 0) {
      const words = AchievementWords.of(data.achievements);
      text
        .line()
        .bold('🏅 Достижения:')
        .text(` ${words.join(' · ')}`);
    }

    const { rows, more } = data.studies;
    if (rows.length > 0) {
      text.paragraph().bold('📚 Потоки:');
      for (const row of rows) {
        const title =
          row.title === undefined ? 'поток не найден' : `«${row.title}»`;
        text.line().text(`• ${title} — ${StudyOutcomeText.of(row)}`);
      }
      if (more > 0) text.line().text(`… и ещё ${more}`);
    }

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
    DirectChannelHint.of(actions, 'message', contact).appendTo(text);
    if (!contact.hasNick) {
      text.paragraph();
      contact.appendHint(text);
    }
    return kit.message(text.build(), options, contact.links(kit));
  },
});
