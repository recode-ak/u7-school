import { QuestionnaireEvents } from '@o-scl/domain/questionnaire/contract';
import { EventReactionDef } from 'dmg-core';
import { WishArDef } from '../wish.ar';

/**
 * Пометка желания брошенным по прерыванию анкеты. Выбор желания и
 * допустимость перехода решает `WishAr`; чужие анкеты игнорируются.
 */
export const AbandonWishErDef = EventReactionDef.define({
  name: 'abandonWish',
  label: 'Пометить желание брошенным по прерыванию анкеты',
  description:
    'Когда анкета курса прервана (решением пользователя; по простою анкеты больше не прерываются, причина `timeout` — только у лежащих записей), его ожидающее анкету желание на этот курс становится брошенным; остальные желания и чужие анкеты не затрагиваются.',
  on: [QuestionnaireEvents.abandoned],
  touches: [WishArDef],
  calls: [],
  emits: [],
});
