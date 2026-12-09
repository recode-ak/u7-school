import {
  MessageAr,
  type MessagesModuleDef,
  SendMessageUcDef,
} from '@u7-scl/domain/messages';
import { GetUserUcDef, UserAr } from '@u7-scl/domain/user/contract';
import {
  type Caller,
  type Identified,
  ok,
  type ReadonlyAr,
  type Trace,
} from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { MessagesDeps } from '../../messages.module';

type Input = ParsedInputOf<typeof SendMessageUcDef>;

/** Контекст правил отправки: пара переписки и цель ответа (если ссылка есть). */
type Loaded = {
  readonly fromUserId: string;
  readonly toUserId: string;
  readonly replyTo: string | undefined;
  readonly target: ReadonlyAr<MessageAr> | undefined;
};

/** Контекст правила достижимости — запись адресата из `user`. */
type Fetched = { readonly recipient: ReadonlyAr<UserAr> };

/**
 * Отправка личного сообщения. Отправитель — субъект вызова. `load` — пара и
 * цель ответа, `fetch` — адресат через `user` (после права), правила — до
 * `execute`; здесь — только создание и регистрация.
 */
export class SendMessageUc extends UseCaseFromDef<
  typeof SendMessageUcDef,
  MessagesDeps,
  Loaded,
  Identified,
  Fetched
> {
  constructor(deps: MessagesDeps, module: typeof MessagesModuleDef) {
    super(SendMessageUcDef, deps, module);
  }

  protected async load(
    { toUserId, replyTo }: Input,
    caller: Caller<Identified>,
  ) {
    const target =
      replyTo === undefined
        ? undefined
        : await this.resolve.messages.findById(replyTo);
    return ok({
      fromUserId: this.subject(caller).uuid,
      toUserId,
      replyTo,
      target,
    });
  }

  protected override async fetch(
    { toUserId }: Input,
    _loaded: Loaded,
    caller: Caller<Identified>,
    trace: Trace,
  ) {
    const res = await this.call(
      GetUserUcDef,
      { uuid: toUserId },
      caller,
      trace,
    );
    if (!res.ok) return res;
    return ok({ recipient: UserAr.readonly(res.value) });
  }

  protected async execute(
    { toUserId, text, replyTo }: Input,
    { fromUserId }: Loaded & Fetched,
    uow: UnitOfWork,
  ) {
    const created = MessageAr.create(
      {
        uuid: crypto.randomUUID(),
        fromUserId,
        toUserId,
        text,
        ...(replyTo !== undefined ? { replyTo } : {}),
      },
      this.now(),
    );
    if (!created.ok) return created;
    uow.register(created.value, this.resolve.messages);
    return ok({ messageId: created.value.uuid });
  }
}
