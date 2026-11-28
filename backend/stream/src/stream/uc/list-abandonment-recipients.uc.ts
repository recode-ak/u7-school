import {
  AbandonmentRecipientsDqs,
  ListAbandonmentRecipientsUcDef,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { type Identified, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';

type Input = ParsedInputOf<typeof ListAbandonmentRecipientsUcDef>;
type Loaded = { readonly recipients: AbandonmentRecipientsDqs };

/**
 * Кого известить об уходе студента: поток для правила пропуска; потока нет —
 * DQS без потока и пустой ответ.
 */
export class ListAbandonmentRecipientsUc extends UseCaseFromDef<
  typeof ListAbandonmentRecipientsUcDef,
  StreamDeps,
  Loaded,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListAbandonmentRecipientsUcDef, deps, module);
  }

  protected async load({ streamId }: Input) {
    const stream = await this.resolve.streams.findById(streamId);
    return ok({ recipients: new AbandonmentRecipientsDqs(stream) });
  }

  protected async execute(
    { userId, who, cause }: Input,
    { recipients }: Loaded,
    __: UnitOfWork,
  ) {
    return ok(recipients.recipients({ userId, who, cause }));
  }
}
