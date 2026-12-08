import { StudentEvents } from '@u7-scl/domain/stream/contract';
import { EventReactionDef } from 'dmg-core';
import { ReviewCampaignArDef } from '../review-campaign.ar';

/**
 * Возврат студента в поток (`student.reinstated`) досрочно закрывает его окно
 * «ушёл» этого потока — `ReviewCampaignAr.closeWindow`. Кампании «ушёл» нет
 * (событие обогнало создание, состав был недоступен) — успех без записи.
 * Окно «завершил» и чужие пары не трогаются; события нет — окно читают по
 * времени.
 */
export const CloseLeftCampaignErDef = EventReactionDef.define({
  name: 'closeLeftCampaign',
  label: 'Закрыть окно отзывов об уходе вернувшегося',
  description:
    'Когда ушедший студент возвращается в поток, окно отзывов о его уходе закрывается в момент возврата; написанные отзывы остаются, новые в этом окне не принимаются.',
  on: [StudentEvents.reinstated],
  touches: [ReviewCampaignArDef],
  calls: [],
  emits: [],
});
