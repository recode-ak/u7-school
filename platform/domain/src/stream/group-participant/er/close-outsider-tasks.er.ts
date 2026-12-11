import { CloseTasksUcDef } from '@u7-scl/domain/task/contract';
import { EventReactionDef } from 'dmg-core';
import { GroupParticipantEvents } from '../group-participant.events';

/**
 * По участнику без основания решили — исключили или оставили — дело уходит
 * у всех организаторов, где бы его ни решили.
 */
export const CloseOutsiderTasksErDef = EventReactionDef.define({
  name: 'closeOutsiderTasks',
  label: 'Закрыть задачи по участнику без основания',
  description:
    'Когда участника без основания исключили из группы студентов или оставили в ней, задачи по нему закрываются у всех организаторов с исходом «решено».',
  on: [
    GroupParticipantEvents.outsiderExcluded,
    GroupParticipantEvents.outsiderKept,
  ],
  touches: [],
  calls: [CloseTasksUcDef],
  emits: [],
});
