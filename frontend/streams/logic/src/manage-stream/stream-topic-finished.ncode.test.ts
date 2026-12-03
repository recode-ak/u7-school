import { describe, expect, test } from 'bun:test';
import { GetStreamUcDef, StreamErrors } from '@u7-scl/domain/stream/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { CoreErrors, err, ok } from 'dmg-core';
import { streamId, streamOf } from '../streams-world.test-kit';
import { StreamTopicFinishedNotificationCode } from './stream-topic-finished.ncode';

// Код уведомления в тему «Поток завершён» (Ф6, П-5): название потока и день
// удаления темы читаются из `getStream` — уведомление в место читает система,
// получателя-человека нет (D-UI-143). День приходит строкой школы `ГГГГ-ММ-ДД`:
// формат дня — у вида (`stream-topic-finished.view.test.ts`). Место — query
// `listStreamTopicPlaces` (`list-stream-topic-places.uc.test.ts`). Данные видит
// вся группа: ссылок нет (UI-41).

const STREAM = streamId(1);
const payload = { streamId: STREAM } as const;

const code = new StreamTopicFinishedNotificationCode();

describe('streamTopicFinished — данные', () => {
  test('название и день удаления темы — из getStream по streamId события', async () => {
    const stub = new ReadStub().answer(
      GetStreamUcDef,
      ok(streamOf(1, { topicRemovalDay: '2026-12-09' })),
    );

    const result = await code.load({ payload, read: stub.read });

    expect(result).toEqual(
      ok({ streamTitle: 'Поток 1', topicRemovalDay: '2026-12-09' }),
    );
    expect(stub.calls).toEqual([
      { uc: 'getStream', input: { streamId: STREAM } },
    ]);
  });

  test('отказ getStream — отказ загрузки, сообщения в тему нет', async () => {
    const refused = CoreErrors.ACCESS_DENIED.make({
      rule: 'allowAll',
      denyMessage: 'Нет',
    });
    const stub = new ReadStub().answer(GetStreamUcDef, err(refused));

    expect(await code.load({ payload, read: stub.read })).toEqual(err(refused));
  });

  test('дня удаления нет (тему сняли) — STREAM_NOT_FOUND, сообщения в тему нет', async () => {
    const stub = new ReadStub().answer(GetStreamUcDef, ok(streamOf(1)));

    expect(await code.load({ payload, read: stub.read })).toEqual(
      err(StreamErrors.NOT_FOUND.make({ streamId: STREAM })),
    );
  });
});

describe('streamTopicFinished — ссылки', () => {
  test('ссылок нет: сообщение в тему видят все, кнопки ведут в личный диалог (UI-41)', () => {
    const data = { streamTitle: 'Поток 1', topicRemovalDay: '2026-12-09' };

    expect(code.links?.(data, payload) ?? []).toEqual([]);
  });
});
