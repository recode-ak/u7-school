import {
  ListStreamTopicPlacesUcDef,
  type StreamAr,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { type Identified, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';

type Input = ParsedInputOf<typeof ListStreamTopicPlacesUcDef>;

/** Поток из события; потока нет — места нет. */
type Loaded = { readonly stream: StreamAr | undefined };

/**
 * Место сообщения о завершении потока (Ф6, В9): query получателей
 * уведомления в место, зовёт система без субъекта. Место темы отвечает домен
 * (`topicPlace()`); темы нет — пусто, и `dmg-ui` сообщения не отправит.
 * Ничего не пишет.
 */
export class ListStreamTopicPlacesUc extends UseCaseFromDef<
  typeof ListStreamTopicPlacesUcDef,
  StreamDeps,
  Loaded,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListStreamTopicPlacesUcDef, deps, module);
  }

  protected async load({ streamId }: Input) {
    return ok({ stream: await this.resolve.streams.findById(streamId) });
  }

  protected async execute(_: Input, { stream }: Loaded, __: UnitOfWork) {
    const place = stream?.topicPlace();
    return ok(place === undefined ? [] : [place]);
  }
}
