import {
  GetMessageUcDef,
  type MessageAr,
  MessageErrors,
  type MessagesModuleDef,
} from '@u7-scl/domain/messages';
import { type Identified, ok } from 'dmg-core';
import { type ParsedInputOf, UseCaseFromDef } from 'dmg-core/app';
import type { MessagesDeps } from '../../messages.module';

type Input = ParsedInputOf<typeof GetMessageUcDef>;

/** Контекст Policy `isParticipant`. */
type Loaded = { readonly message: MessageAr };

export class GetMessageUc extends UseCaseFromDef<
  typeof GetMessageUcDef,
  MessagesDeps,
  Loaded,
  Identified
> {
  constructor(deps: MessagesDeps, module: typeof MessagesModuleDef) {
    super(GetMessageUcDef, deps, module);
  }

  protected async load({ messageId }: Input) {
    const message = await this.resolve.messages.findById(messageId);
    return message
      ? ok({ message })
      : MessageErrors.NOT_FOUND.err({ messageId });
  }

  protected async execute(_input: Input, { message }: Loaded) {
    return ok(message.view());
  }
}
