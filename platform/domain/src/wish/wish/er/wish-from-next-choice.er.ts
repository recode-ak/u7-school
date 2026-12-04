import { GetModulePlaceUcDef } from '@u7-scl/domain/course/contract';
import { StudentEvents } from '@u7-scl/domain/stream/contract';
import { EventReactionDef } from 'dmg-core';
import { WishArDef } from '../wish.ar';

/**
 * Желание по выбору «что дальше» выпускника: какое желание создать или
 * отменить, решает `WishNextChoiceDcs`; место модуля потока (следующий
 * модуль для «дальше», наличие в курсе для «повторить») знает модуль курсов. Приглашение на поток желание получит обычным путём —
 * `inviteWishers` при открытии набора. Событий у создания и отмены желания нет.
 */
export const WishFromNextChoiceErDef = EventReactionDef.define({
  name: 'wishFromNextChoice',
  label: 'Желание по выбору «что дальше»',
  description:
    'Когда выпускник выбрал «учиться дальше» или «повторить», появляется желание пройти следующий или тот же модуль — при открытии набора придёт приглашение; смена выбора отменяет желание прошлого выбора, выраженные самим желания не меняются.',
  on: [StudentEvents.nextPreferenceChosen],
  touches: [WishArDef],
  calls: [GetModulePlaceUcDef],
  emits: [],
});
