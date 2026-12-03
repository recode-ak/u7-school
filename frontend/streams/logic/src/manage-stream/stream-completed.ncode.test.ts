import { describe, expect, test } from 'bun:test';
import {
  GetStreamUcDef,
  GetStudentInStreamUcDef,
} from '@u7-scl/domain/stream/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { StreamNextScreenDef } from '@u7-scl/ui';
import { CoreErrors, err, ok } from 'dmg-core';
import { streamId, streamOf } from '../streams-world.test-kit';
import { StreamCompletedNotificationCode } from './stream-completed.ncode';

// Код личного уведомления выпускнику «Поток завершён» (Ф6, П-4, П-5): название
// потока и день удаления темы — из `getStream`, исход записи — из
// `getStudentInStream`; оба читаются от имени получателя (D-UI-23). Дня нет —
// у потока нет живой темы (вариант текста «темы нет»). Получателей решает
// `listTopicWarningRecipients`; тексты вариантов — `stream-completed.view.test.ts`.
// Ссылка — «Что дальше?» этого потока.

const STREAM = streamId(1);
const payload = { streamId: STREAM } as const;

const code = new StreamCompletedNotificationCode();

/** Ответ `getStudentInStream`: запись есть и она `passed` или нет; `student` не задан — записи нет. */
const recordOf = (passed?: boolean) =>
  ok(passed === undefined ? {} : { student: { passed } });

const stubOf = (
  stream = streamOf(1, { topicRemovalDay: '2026-12-09' }),
  record = recordOf(true),
) =>
  new ReadStub()
    .answer(GetStreamUcDef, ok(stream))
    .answer(GetStudentInStreamUcDef, record);

describe('streamCompleted — данные', () => {
  test('название и день удаления — из getStream, canChooseNext — «прошёл» из записи; чтения по streamId события', async () => {
    const stub = stubOf();

    const result = await code.load({ payload, read: stub.read });

    expect(result).toEqual(
      ok({
        streamTitle: 'Поток 1',
        topicRemovalDay: '2026-12-09',
        canChooseNext: true,
      }),
    );
    expect([...stub.calls].sort((a, b) => a.uc.localeCompare(b.uc))).toEqual([
      { uc: 'getStream', input: { streamId: STREAM } },
      { uc: 'getStudentInStream', input: { streamId: STREAM } },
    ]);
  });

  test('модуль не пройден — canChooseNext: false («дальше» недоступно)', async () => {
    const stub = stubOf(undefined, recordOf(false));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toEqual(
      ok({
        streamTitle: 'Поток 1',
        topicRemovalDay: '2026-12-09',
        canChooseNext: false,
      }),
    );
  });

  test('записи в потоке нет — canChooseNext: false, уведомление не падает', async () => {
    const stub = stubOf(undefined, recordOf());

    const result = await code.load({ payload, read: stub.read });

    expect(result).toEqual(
      ok({
        streamTitle: 'Поток 1',
        topicRemovalDay: '2026-12-09',
        canChooseNext: false,
      }),
    );
  });

  test('живой темы нет (getStream без дня удаления) — данные без topicRemovalDay', async () => {
    const stub = stubOf(streamOf(1));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(
      ok({ streamTitle: 'Поток 1', canChooseNext: true }),
    );
  });

  test.each([
    ['getStream', GetStreamUcDef],
    ['getStudentInStream', GetStudentInStreamUcDef],
  ])('отказ %s — отказ загрузки, уведомления нет', async (_, uc) => {
    const refused = CoreErrors.ACCESS_DENIED.make({
      rule: 'allowAll',
      denyMessage: 'Нет',
    });
    const stub = stubOf().answer(uc, err(refused));

    expect(await code.load({ payload, read: stub.read })).toEqual(err(refused));
  });
});

describe('streamCompleted — ссылка', () => {
  test('одна ссылка — «Что дальше?» потока из события', () => {
    const data = {
      streamTitle: 'Поток 1',
      topicRemovalDay: '2026-12-09',
      canChooseNext: true,
    };

    expect(code.links?.(data, payload)).toEqual([
      StreamNextScreenDef.at({ streamId: STREAM }),
    ]);
  });
});
