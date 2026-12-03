import {
  AcceptGroupJoinUcDef,
  AcceptGroupLeaveUcDef,
  ListGroupExclusionsUcDef,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import type { ChatCommunitySpec } from 'dmg-ui/chat-ui';

/**
 * Манифест сообщества «группа студентов школы», отдельный от школьного: сигнал
 * `joined`/`left` вызывает все манифесты своего вида с одним ключом, а ключ
 * `students` школьным UC не подходит. Объект один — для `Communities` и графа
 * (D-UI-60). Незнакомого до сигнала регистрирует `TelegramGuests`.
 *
 * @see open-school-communities.ts — почему исполнителей два (D-UI-59)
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
        'Студент ушёл с потока любым путём — его исключают из группы студентов школы, только если оснований остаться у него нет (Р-10).',
      event: StudentEvents.abandoned,
      uc: ListGroupExclusionsUcDef,
      input: { studentId: 'studentId' },
      operation: 'exclude',
      targets: { community: 'community', person: 'person' },
    },
    {
      name: 'studentPreferenceExclusion',
      label: 'Пересчитать группу после смены выбора «что дальше»',
      description:
        'Выбор выпускника изменился — основания членства пересчитываются, и если их больше нет, его исключают из группы студентов школы.',
      event: StudentEvents.nextPreferenceChosen,
      uc: ListGroupExclusionsUcDef,
      input: { studentId: 'studentId' },
      operation: 'exclude',
      targets: { community: 'community', person: 'person' },
    },
  ],
};
