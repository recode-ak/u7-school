import {
  GetCoursesIncludingModuleUcDef,
  GetSameModulesUcDef,
} from '@u7-scl/domain/course/contract';
import { StudentEvents } from '@u7-scl/domain/stream/contract';
import { EventReactionDef } from 'dmg-core';
import { WishArDef } from '../wish.ar';

/**
 * Реализация желаний зачислением или принятой заявкой в идущий поток (у обоих
 * событий `userId` и `moduleId`). Что спросить у курса и какие желания
 * реализовать, решает `WishFulfillmentDcs`; события реализации у `wish` нет.
 */
export const FulfillWishErDef = EventReactionDef.define({
  name: 'fulfillWish',
  label: 'Отметить желание реализованным',
  description:
    'Когда студент зачислен на поток или его заявку в идущий поток приняли, его желания пройти курс этого модуля или сам модуль становятся реализованными; остальные желания не меняются.',
  on: [StudentEvents.enrolled, StudentEvents.requestApproved],
  touches: [WishArDef],
  calls: [GetCoursesIncludingModuleUcDef, GetSameModulesUcDef],
  emits: [],
});
