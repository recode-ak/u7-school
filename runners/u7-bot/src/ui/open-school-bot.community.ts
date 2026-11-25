import {
  JoinCommunityUcDef,
  LeaveCommunityUcDef,
} from '@u7-scl/domain/user/contract';
import type { ChatCommunitySpec } from 'dmg-ui/chat-ui';

/**
 * Манифест сообщества школы (D-UI-60, D-OS-7): сигналы группы мессенджера
 * вызывают системные UC модуля `user`. Один объект — для графа и для
 * `Communities`. Бота убрали и заявка на вступление — манифестов нет:
 * роли не меняются. Незнакомого до сигнала регистрирует `TelegramGuests`.
 */
export const OPEN_SCHOOL_COMMUNITY: ChatCommunitySpec = {
  signals: [
    {
      name: 'joined',
      label: 'Участник вступил в сообщество',
      description: 'Вступивший в группу сообщества получает роль подписчика.',
      signal: 'joined',
      uc: JoinCommunityUcDef,
      input: { userId: 'person', community: 'community' },
    },
    {
      name: 'botAdded',
      label: 'Бота добавили в сообщество',
      description:
        'Добавивший бота в группу сообщества получает роль подписчика.',
      signal: 'added',
      uc: JoinCommunityUcDef,
      input: { userId: 'person', community: 'community' },
    },
    {
      name: 'left',
      label: 'Участник вышел из сообщества',
      description: 'Вышедший из группы сообщества теряет роль подписчика.',
      signal: 'left',
      uc: LeaveCommunityUcDef,
      input: { userId: 'person', community: 'community' },
    },
  ],
};
