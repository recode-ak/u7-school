import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { SchoolHubScreenDef } from './school-hub.screen';

/**
 * Сообщество школы: ссылка на группу из сведений при сборке, UC не
 * читает. Возврат в хаб — явное действие.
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
  actions: {
    hub: {
      label: '⬅️ Назад в школу',
      description: 'Возврат в хаб школы.',
      to: (): readonly AnyScreenDef[] => [SchoolHubScreenDef],
    },
  },
  examples: {
    full: {
      label: 'Сообщество школы',
      description: 'Ссылка на группу сообщества показана в тексте.',
      params: {},
      data: { communityUrl: 'https://t.me/+communityInvite' },
    },
  },
});
