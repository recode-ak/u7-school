import { PolicyDef, type ReadonlyAr, Rule } from 'dmg-core';
import type { MessageAr } from './message.ar';

/** Контекст права: загруженное сообщение. */
export type MessageCtx = { readonly message: ReadonlyAr<MessageAr> };

const isParticipant = Rule.of({
  name: 'isParticipant',
  label: 'Участник переписки',
  denyMessage: 'Читать сообщение могут только отправитель и адресат.',
  check: (subject: { readonly uuid: string }, { message }: MessageCtx) =>
    message.isSentBy(subject.uuid) || message.isAddressedTo(subject.uuid),
});

/** Права на сообщения: читают только участники — отправитель и адресат. */
export const MessagePolicy = PolicyDef.define({
  name: 'message',
  label: 'Права на личные сообщения',
  description: 'Кто может читать сообщение: его отправитель и адресат.',
  rules: { isParticipant },
});
