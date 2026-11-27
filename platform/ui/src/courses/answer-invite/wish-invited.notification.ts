import { GetCourseUcDef, GetModuleUcDef } from '@u7-scl/domain/course/contract';
import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import { WishEvents } from '@u7-scl/domain/wish/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { InviteTargetKind } from './invite-data';
import { StreamInviteScreenDef } from './stream-invite.screen';

/** Желающий узнаёт, что открылся набор на поток по его цели; детали — на экране. */
export const WishInvitedNotificationDef = NotificationDef.define({
  name: 'wishInvited',
  label: 'Открылся набор',
  description:
    'Желающему сообщают, что открыт набор на поток по цели его желания.',
  event: WishEvents.invited,
  recipients: { from: 'payload', fields: ['userId'] },
  reads: [GetStreamUcDef, GetCourseUcDef, GetModuleUcDef],
  data: v.object({
    kind: InviteTargetKind,
    title: v.pipe(v.string(), v.description('Название курса или модуля цели')),
    stream: v.pipe(v.string(), v.description('Название потока')),
  }),
  links: () => [StreamInviteScreenDef],
  examples: {
    course: {
      label: 'Курс',
      description: 'Открыт набор на курс, который человек хочет пройти.',
      data: {
        kind: 'course',
        title: 'JavaScript с нуля',
        stream: 'JS-1 осень',
      },
    },
    module: {
      label: 'Модуль',
      description: 'Открыт набор на модуль, который человек хочет пройти.',
      data: { kind: 'module', title: 'Основы TypeScript', stream: 'TS-2 зима' },
    },
  },
});
