import {
  AcceptGroupJoinUcDef,
  AcceptGroupLeaveUcDef,
  ListGroupExclusionsUcDef,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import type { ChatCommunitySpec } from 'dmg-ui/chat-ui';

/**
 * Манифест сообщества «группа студентов школы» (П-1). Отдельный от школьного:
 * исполнитель сигналов выбирает манифест по виду сигнала и вызывает все
 * подошедшие с одним ключом сообщества, а ключ группы студентов (`students`)
 * школьным UC не подходит. Объект один — для `Communities` и объединённого
 * манифеста графа.
 *
 * Вступление и уход вызывают системные UC модуля `stream`; реакция исключает
 * ушедшего с потока студента из группы. Незнакомого до сигнала регистрирует
 * `TelegramGuests`.
 */
export const OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY: ChatCommunitySpec = {
  signals: [
    {
      name: 'studentJoined',
      label: 'Участник вступил в группу студентов',
      description:
        'Вступление в группу студентов: постороннему (не студенту идущего потока) уходит событие ментору, студенту — ничего.',
      signal: 'joined',
      uc: AcceptGroupJoinUcDef,
      input: { userId: 'person' },
      strangers: true,
    },
    {
      name: 'studentLeft',
      label: 'Участник вышел из группы студентов',
      description:
        'Уход из группы студентов: у живой записи студента публикуется событие для ментора его потока.',
      signal: 'left',
      uc: AcceptGroupLeaveUcDef,
      input: { userId: 'person' },
    },
  ],
  reactions: [
    {
      name: 'studentExclusion',
      label: 'Исключить ушедшего из группы студентов',
      description:
        'Студент ушёл с потока любым путём — его исключают из группы студентов школы.',
      event: StudentEvents.abandoned,
      uc: ListGroupExclusionsUcDef,
      input: { userId: 'userId' },
      operation: 'exclude',
      targets: { community: 'community', person: 'person' },
    },
  ],
};
