import { OpenTasksUcDef } from '@u7-scl/domain/task/contract';
import { EventReactionDef } from 'dmg-core';
import { GroupParticipantEvents } from '../group-participant.events';

/**
 * В группу вошёл участник без основания — дело в «Моих задачах» каждого
 * организатора школы. Ключ дела — участник группы, `refs` — участник и
 * человек.
 */
export const OpenOutsiderTasksErDef = EventReactionDef.define({
  name: 'openOutsiderTasks',
  label: 'Открыть задачи по участнику без основания',
  description:
    'Когда в группу студентов вошёл человек без основания, каждому организатору школы открывается задача «участник ждёт решения».',
  on: [GroupParticipantEvents.outsiderJoined],
  touches: [],
  calls: [OpenTasksUcDef],
  emits: [],
});
