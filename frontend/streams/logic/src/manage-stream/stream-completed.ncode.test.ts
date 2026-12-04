import { describe, expect, test } from 'bun:test';
import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { CoreErrors, err, ok } from 'dmg-core';
import { streamId, streamOf } from '../streams-world.test-kit';
import { StreamCompletedNotificationCode } from './stream-completed.ncode';

// Код личного уведомления выпускнику «Поток завершён»: название потока и
// день удаления темы — из `getStream`, читается от имени получателя
// (D-UI-23). Исход и «Что дальше?» в сообщении не участвуют (Д-4): итог
// приходит отдельным `studyOutcome`, выбор — с карточки потока и
// напоминания. Дня нет — у потока нет живой темы (вариант текста «темы нет»).
// Получателей решает `listTopicWarningRecipients`; тексты вариантов —
// `stream-completed.view.test.ts`. Ссылок нет.

const STREAM = streamId(1);
const payload = { streamId: STREAM } as const;

const code = new StreamCompletedNotificationCode();

const stubOf = (stream = streamOf(1, { topicRemovalDay: '2026-12-09' })) =>
  new ReadStub().answer(GetStreamUcDef, ok(stream));

describe('streamCompleted — данные', () => {
  test('название и день удаления — из getStream, других полей нет; чтение — только getStream по streamId события', async () => {
    const stub = stubOf();

    const result = await code.load({ payload, read: stub.read });

    expect<unknown>(result).toStrictEqual(
      ok({ streamTitle: 'Поток 1', topicRemovalDay: '2026-12-09' }),
    );
    expect(stub.calls).toEqual([
      { uc: 'getStream', input: { streamId: STREAM } },
    ]);
  });

  test('живой темы нет (getStream без дня удаления) — данные без topicRemovalDay', async () => {
    const stub = stubOf(streamOf(1));

    const result = await code.load({ payload, read: stub.read });

    expect<unknown>(result).toStrictEqual(ok({ streamTitle: 'Поток 1' }));
  });

  test('отказ getStream — отказ загрузки, уведомления нет', async () => {
    const refused = CoreErrors.ACCESS_DENIED.make({
      rule: 'allowAll',
      denyMessage: 'Нет',
    });
    const stub = stubOf().answer(GetStreamUcDef, err(refused));

    expect(await code.load({ payload, read: stub.read })).toEqual(err(refused));
  });
});

describe('streamCompleted — ссылка', () => {
  test('ссылок нет: «Что дальше?» ушла с этого сообщения (Д-4)', () => {
    const data = { streamTitle: 'Поток 1', topicRemovalDay: '2026-12-09' };

    expect(code.links?.(data, payload) ?? []).toEqual([]);
  });
});
