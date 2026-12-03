import { StreamEvents } from '@u7-scl/domain/stream/contract';
import { ok } from 'dmg-core';
import type { EnvelopeOf } from 'dmg-core/app';
import { StreamTopicsFake } from '../topics/stream-topics.fake';
import { HANDLE } from '../topics/stream-topics.fixture';
import { MODULE, makeEnv, STREAM, T0 } from './uc/stream-uc.fixture';

/**
 * Стенд ER и Job темы потока (Ф6.2): стенд UC потока и порт тем — фейк. Тему
 * создаёт `createOutcome` с ссылкой `HANDLE`; исходы остальных вызовов задаёт
 * тест. `topics` кладётся в `deps` здесь, пока фикстуры UC не знают порт.
 */
export function makeTopicEnv() {
  const env = makeEnv();
  const topics = new StreamTopicsFake();
  topics.createOutcome = () => ok(HANDLE);
  return { ...env, topics, deps: { ...env.deps, topics } };
}

const delivery = (streamId: string) => ({
  eventId: crypto.randomUUID(),
  occurredAt: T0,
  aggregateId: streamId,
  cause: { kind: 'request' as const, requestId: 'r-1' },
  correlationId: 'c-1',
});

/** Конверт `stream.created`: доставка в ER, как её отдаёт шина. */
export function created(
  streamId = STREAM,
): EnvelopeOf<typeof StreamEvents.created> {
  return {
    ...StreamEvents.created.make({ streamId, moduleId: MODULE }),
    ...delivery(streamId),
  };
}

/** Конверт `stream.completed`. */
export function completed(
  streamId = STREAM,
): EnvelopeOf<typeof StreamEvents.completed> {
  return {
    ...StreamEvents.completed.make({ streamId }),
    ...delivery(streamId),
  };
}
