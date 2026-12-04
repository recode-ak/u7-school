import { getGlobalLogger } from '@u7-scl/assembly';
import {
  GetActiveStudentUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import { StreamCardScreenDef } from '@u7-scl/ui';
import * as v from 'valibot';
import { dispatchModuleUc } from '../core/dispatch-uc';
import type { U7BotActor, U7BotUiAppResolve } from '../core/u7-bot-app-meta';
import type { ActiveStreamLookupSpec } from './active-stream-lookup.types';

/** Поток записи — по схеме адреса экрана: строку из ответа домена не доверяем. */
const StreamIdSchema = StreamCardScreenDef.params;

/**
 * Поток живой записи актора — общий поиск мостов `stream` и `learning`: id из
 * кода прежней кнопки не доверяем, поток определяет домен. Записи нет или
 * отказ чтения — `undefined`: мост открывает безопасный экран своего моста.
 * В warn — только код отказа, без человека и записи.
 * @see runners/u7-bot/src/bridge/stream-bridge-controller.test.ts
 */
export class ActiveStreamLookup {
  constructor(private readonly spec: ActiveStreamLookupSpec) {}

  /** Отказ UC внутри `dispatchModuleUc`: код отказа без идентификаторов (ERR-07). */
  readonly warnUc = (message: string, meta: { uc: string }): void => {
    getGlobalLogger()?.warn(this.spec.source, message, meta);
  };

  /** Отказ чтения — только код отказа, без данных человека и записи (ERR-07). */
  readonly warnRefusal = (message: string, code: string): void => {
    getGlobalLogger()?.warn(this.spec.source, message, { code });
  };

  /** Поток живой записи актора; записи нет или отказ чтения — `undefined`. */
  async streamOf(
    actor: U7BotActor,
    resolve: Pick<U7BotUiAppResolve, 'appApi' | 'callers'>,
  ): Promise<string | undefined> {
    const res = await dispatchModuleUc(
      StreamModuleDef,
      GetActiveStudentUcDef.command({ userId: actor.user.uuid }),
      {
        resolve,
        caller: actor,
        telegramId: actor.user.view().telegramId,
        warn: this.warnUc,
      },
    );
    if (!res.ok) {
      this.warnRefusal(this.spec.refusal, res.error.code);
      return undefined;
    }
    const streamId = res.value.student?.streamId;
    return typeof streamId === 'string' && v.is(StreamIdSchema, { streamId })
      ? streamId
      : undefined;
  }
}
