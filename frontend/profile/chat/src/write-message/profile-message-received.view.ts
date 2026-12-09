import { ProfileMessageReceivedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { AchievementWords } from '../shared/achievement-words';
import { ContactLinks } from '../shared/contact-links';

/** Шапка без имени профиля: отправитель не найден. */
const NO_NAME_HEADER = '✉️ Тебе написали:';

/**
 * «Тебе написали»: «✉️ {имя} ({достижения}) пишет:», пустая строка и текст как
 * есть, без своей разметки — спецсимволы экранирует мессенджер. Есть ник —
 * последней строкой предложение ответить в личку: Telegram сам делает ник
 * ссылкой на личный чат.
 */
export const ProfileMessageReceivedView = NotificationPresenter.for(
  ProfileMessageReceivedNotificationDef,
  ({ person, achievements, text }) => {
    const words = AchievementWords.of(achievements);
    const suffix = words.length === 0 ? '' : ` (${words.join(' · ')})`;
    const header =
      person === undefined
        ? NO_NAME_HEADER
        : `✉️ ${person.name}${suffix} пишет:`;
    const lines = [header, '', text];
    const direct =
      person === undefined ? undefined : ContactLinks.directLine(person);
    if (direct !== undefined) lines.push('', direct);
    return lines.join('\n');
  },
);
