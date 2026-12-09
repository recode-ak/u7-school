import type { GetUserUcDef } from '@u7-scl/domain/user/contract';
import type { ReadPort } from 'dmg-ui';

/** Порт чтения формы сообщения: запись адресата. */
export type RecipientRead = ReadPort<{
  readonly reads: readonly [typeof GetUserUcDef];
}>;
