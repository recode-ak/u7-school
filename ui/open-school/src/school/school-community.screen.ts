import { ScreenDef } from 'dmg-ui';
import * as v from 'valibot';

/**
 * Сообщество школы: ссылка на группу из сведений при сборке, UC не
 * читает. Возврат в хаб — автокнопка «Назад» беседы (D-UI-108).
 */
export const SchoolCommunityScreenDef = ScreenDef.define({
  name: 'schoolCommunity',
  label: 'Сообщество школы',
  description: 'Что даёт сообщество школы и ссылка на группу.',
  params: v.strictObject({}),
  reads: [],
  data: v.object({
    communityUrl: v.pipe(
      v.string(),
      v.url(),
      v.description('Ссылка на группу сообщества школы'),
    ),
  }),
  examples: {
    full: {
      label: 'Сообщество школы',
      description: 'Ссылка на группу сообщества показана в тексте.',
      params: {},
      data: { communityUrl: 'https://t.me/+communityInvite' },
    },
  },
});
