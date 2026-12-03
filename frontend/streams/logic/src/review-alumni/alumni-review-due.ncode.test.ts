import { describe, expect, test } from 'bun:test';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { AlumniReviewScreenDef } from '@u7-scl/ui';
import { ok } from 'dmg-core';
import { AlumniReviewDueNotificationCode } from './alumni-review-due.ncode';

// Код уведомления организаторам «Пора пересмотреть выпускников» (Ф7.3, В10,
// П-4): событие `groupReview.requested` уже несёт число людей — данные уведомления
// `{ count }` берутся из payload, чтений нет (имён в тексте нет, список живой
// читает экран). Ссылка — «Пересмотр выпускников» без параметров. Получателей
// (только организаторы школы, ментор и организатор в одном лице — одно сообщение)
// решает `listSchoolOrganizers` — проверяет e2e `streams-alumni-review`; пустое
// уведомление не уходит — Job не пишет событие (тест Job). Тексты —
// `alumni-review-due.view.test.ts` и снимки примеров.

const REVIEW = '00000000-0000-4000-8000-0000000d0001';

const code = new AlumniReviewDueNotificationCode();

describe('alumniReviewDue — данные', () => {
  test.each([1, 2, 20])(
    'число в данных — count из payload (%d); профили и прочие чтения не нужны',
    async (count) => {
      const stub = new ReadStub();

      const result = await code.load({
        payload: { reviewId: REVIEW, count },
        read: stub.read,
      });

      expect(result).toEqual(ok({ count }));
      expect(stub.calls).toEqual([]);
    },
  );
});

describe('alumniReviewDue — ссылка', () => {
  test('одна ссылка — экран «Пересмотр выпускников» без параметров', () => {
    expect(code.links(undefined, { reviewId: REVIEW, count: 3 })).toEqual([
      AlumniReviewScreenDef.at({}),
    ]);
  });
});
