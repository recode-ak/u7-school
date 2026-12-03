import {
  GetEnrollmentAttemptsUcDef,
  StreamErrors,
} from '@u7-scl/domain/stream/contract';
import { ok } from 'dmg-core';
import type { RuntimeKit } from 'dmg-ui/testing/fixtures';
import { refuse, StreamsWorld } from './streams-world.test-kit';

/**
 * Мир потоков для экрана записи: к миру добавлено чтение попыток слова
 * (`getEnrollmentAttempts`) — остаток и блокировка из `withAttempts`, нет записи —
 * три попытки. Отдельно от `StreamsWorld`, чтобы остальные экраны потоков не
 * зависели от этого чтения; поток не найден — тот же отказ, что у `getStream`.
 */
export class EnrollWorld extends StreamsWorld {
  override kit(): RuntimeKit {
    const kit = super.kit();
    kit.ucs.answer(GetEnrollmentAttemptsUcDef, (call) => {
      const { streamId } = call.input as { streamId: string };
      if (!this.streams.has(streamId)) {
        return refuse(StreamErrors.NOT_FOUND.make({ streamId }));
      }
      return ok(this.attemptsOf(streamId));
    });
    return kit;
  }
}
