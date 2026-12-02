import {
  ListStreamGroupRecipientsUcDef,
  StreamGroupRecipientsDqs,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { type Identified, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';

type Input = ParsedInputOf<typeof ListStreamGroupRecipientsUcDef>;
type Loaded = { readonly recipients: StreamGroupRecipientsDqs };

/**
 * Кого известить о событии группы студентов: поток из репозитория (получатель —
 * его ментор), организаторы — из зависимости `school`. Потока нет — не ошибка:
 * получателей меньше.
 */
export class ListStreamGroupRecipientsUc extends UseCaseFromDef<
  typeof ListStreamGroupRecipientsUcDef,
  StreamDeps,
  Loaded,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListStreamGroupRecipientsUcDef, deps, module);
  }

  protected async load({ streamId }: Input) {
    const stream = await this.resolve.streams.findById(streamId);
    return ok({
      recipients: new StreamGroupRecipientsDqs(
        stream,
        this.resolve.school.organizerIds(),
      ),
    });
  }

  protected async execute(_: Input, { recipients }: Loaded, __: UnitOfWork) {
    return ok(recipients.recipients());
  }
}
